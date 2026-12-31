import { extractText } from "unpdf";
import { QuizQuestion, StoryLength } from "@/types";
import { nanoid } from "nanoid";

export interface AiKeys {
  geminiKey?: string | null;
  groqKey?: string | null;
  openrouterKey?: string | null;
}

function resolveKeys(teacherKeys?: AiKeys) {
  return {
    gemini: teacherKeys?.geminiKey?.trim() || process.env.GEMINI_API_KEY?.trim() || "",
    groq: teacherKeys?.groqKey?.trim() || process.env.GROQ_API_KEY?.trim() || "",
    openrouter:
      teacherKeys?.openrouterKey?.trim() || process.env.OPENROUTER_API_KEY?.trim() || "",
  };
}

function extractJsonObject(raw: string): unknown {
  const cleaned = raw
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf("{");
    const end = cleaned.lastIndexOf("}");
    if (start !== -1 && end !== -1 && end > start) {
      return JSON.parse(cleaned.slice(start, end + 1));
    }
    throw new Error("تعذر قراءة استجابة الذكاء الاصطناعي بصيغة JSON");
  }
}

// ============================================================================
// 1. استخراج الأسئلة من ملف التحضير PDF
// ============================================================================

function buildQuizPrompt(params: {
  questionCount: number;
  subject: string;
  grade: string;
  title: string;
  extractedText?: string;
}) {
  return `أنت خبير تربوي ومصمم اختبارات مدرسية محترف للمرحلة الأساسية والمتوسطة (${params.grade} - مادة ${params.subject} - عنوان الاختبار: ${params.title}).

المطلوب:
اقرأ ملف تحضير الدرس المرفق بدقة، واستخرج منه **${params.questionCount} سؤالاً بالضبط** مناسباً لمستوى الطالب في ${params.grade}.

قواعد صارمة جداً:
1. **ركز حصراً على المادة العلمية والمفاهيم والحقائق والمعاني التي يُعنى بها الطالب ويتعلمها في الدرس.**
2. **يُمنع منعاً باتاً** استخراج أي سؤال عن بيانات التحضير الإدارية أو التوجيهات الموجهة للمعلم (مثل: "ما هو المطلوب من المعلم؟"، "ما هي الوسائل التعليمية؟"، "ما هي أهداف الحصة؟"، "كيف يمهد المعلم للدرس؟"، "التقويم الختامي"، "التاريخ"، "اسم المعلم").
3. نوّع الأسئلة بين نوعين فقط:
   - اختيار من متعدد ("type": "mcq") ويحتوي على 4 خيارات بالضبط، وإجابة واحدة صحيحة.
   - صح أو خطأ ("type": "tf") ويحتوي على خيارين بالضبط هما: ["صح", "خطأ"].
4. اجعل صياغة الأسئلة واضحة، سليمة لغوياً، خالية من الغموض، وتقيس الفهم والاستيعاب لا التعجيز.
5. أخرج النتيجة بصيغة JSON صالحة فقط دون أي مقدمات أو شروحات إضافية، بالشكل التالي:

{
  "questions": [
    {
      "text": "نص السؤال هنا",
      "type": "mcq",
      "options": ["الخيار الأول", "الخيار الثاني", "الخيار الثالث", "الخيار الرابع"],
      "correctIndex": 0
    },
    {
      "text": "عبارة صح أو خطأ هنا",
      "type": "tf",
      "options": ["صح", "خطأ"],
      "correctIndex": 0
    }
  ]
}
${params.extractedText ? `\n\nنص ملف التحضير:\n"""\n${params.extractedText.slice(0, 28000)}\n"""` : ""}`;
}

function normalizeQuestions(raw: unknown): QuizQuestion[] {
  const obj = raw as { questions?: Array<Record<string, unknown>> };
  if (!obj || !Array.isArray(obj.questions)) {
    throw new Error("لم يرجع الذكاء الاصطناعي قائمة أسئلة صالحة");
  }
  return obj.questions.map((q) => {
    const type: "mcq" | "tf" = q.type === "tf" ? "tf" : "mcq";
    let options = Array.isArray(q.options)
      ? q.options.map((o) => String(o).trim()).filter(Boolean)
      : [];
    if (type === "tf") {
      options = ["صح", "خطأ"];
    } else {
      while (options.length < 4) options.push(`خيار ${options.length + 1}`);
      options = options.slice(0, 4);
    }
    let correctIndex = Number(q.correctIndex ?? 0);
    if (Number.isNaN(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
      correctIndex = 0;
    }
    return {
      id: nanoid(8),
      text: String(q.text || "").trim(),
      type,
      options,
      correctIndex,
    };
  }).filter((q) => q.text.length > 0);
}

async function callGeminiWithPdf(
  apiKey: string,
  prompt: string,
  pdfBase64: string
): Promise<unknown> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          parts: [
            { text: prompt },
            {
              inline_data: {
                mime_type: "application/pdf",
                data: pdfBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini error (${res.status}): ${errText}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("استجابة فارغة من Gemini");
  return extractJsonObject(text);
}

async function callOpenAiCompatible(
  endpoint: string,
  apiKey: string,
  model: string,
  prompt: string
): Promise<unknown> {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages: [
        {
          role: "system",
          content: "أنت مساعد تعليمي خبير. أعد دائماً استجابة JSON صالحة فقط بدون أي نص خارج JSON.",
        },
        { role: "user", content: prompt },
      ],
      temperature: 0.4,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`AI Provider error (${res.status}): ${errText}`);
  }
  const data = await res.json();
  const text = data?.choices?.[0]?.message?.content;
  if (!text) throw new Error("استجابة فارغة من مزود الذكاء الاصطناعي");
  return extractJsonObject(text);
}

export async function generateQuizQuestionsFromPdf(params: {
  pdfBuffer: Buffer;
  questionCount: number;
  subject: string;
  grade: string;
  title: string;
  teacherKeys?: AiKeys;
}): Promise<{ questions: QuizQuestion[]; providerUsed: string }> {
  const keys = resolveKeys(params.teacherKeys);
  const errors: string[] = [];

  // 1) المحاولة الأولى: Google Gemini (يقرأ ملف PDF مباشرة بدقة عالية)
  if (keys.gemini) {
    try {
      const prompt = buildQuizPrompt({
        questionCount: params.questionCount,
        subject: params.subject,
        grade: params.grade,
        title: params.title,
      });
      const raw = await callGeminiWithPdf(
        keys.gemini,
        prompt,
        params.pdfBuffer.toString("base64")
      );
      return {
        questions: normalizeQuestions(raw),
        providerUsed: "Google Gemini",
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  // استخراج النص من PDF لاستخدامه مع المزودين الاحتياطيين
  let pdfText = "";
  try {
    const extracted = await extractText(new Uint8Array(params.pdfBuffer), {
      mergePages: true,
    });
    pdfText = extracted.text || "";
  } catch {
    pdfText = "";
  }

  if (!pdfText.trim()) {
    throw new Error(
      keys.gemini
        ? `تعذر استخراج الأسئلة عبر Gemini (${errors.join(" | ")}) ولم يتمكن النظام من قراءة نص PDF للمزود الاحتياطي.`
        : "يرجى إضافة مفتاح Gemini API (أو Groq API لملفات PDF النصية) في الإعدادات لتفعيل استخراج الأسئلة."
    );
  }

  const textPrompt = buildQuizPrompt({
    questionCount: params.questionCount,
    subject: params.subject,
    grade: params.grade,
    title: params.title,
    extractedText: pdfText,
  });

  // 2) المزود الاحتياطي الأول: Groq (تلقائي عند انتهاء حد Gemini)
  if (keys.groq) {
    try {
      const raw = await callOpenAiCompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        keys.groq,
        "llama-3.3-70b-versatile",
        textPrompt
      );
      return {
        questions: normalizeQuestions(raw),
        providerUsed: "Groq (الاحتياطي التلقائي)",
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  // 3) المزود الاحتياطي الثاني: OpenRouter
  if (keys.openrouter) {
    try {
      const raw = await callOpenAiCompatible(
        "https://openrouter.ai/api/v1/chat/completions",
        keys.openrouter,
        "meta-llama/llama-3.3-70b-instruct:free",
        textPrompt
      );
      return {
        questions: normalizeQuestions(raw),
        providerUsed: "OpenRouter (الاحتياطي الثاني)",
      };
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  throw new Error(
    errors.length > 0
      ? `فشل جميع مزودي الذكاء الاصطناعي: ${errors.join(" | ")}`
      : "لم يتم العثور على مفتاح ذكاء اصطناعي. يرجى إضافة GEMINI_API_KEY أو GROQ_API_KEY."
  );
}

// ============================================================================
// 2. توليد قصة تربوية مشكّلة بالحركات بدقة + وصف الشخصيات للصور
// ============================================================================

export interface GeneratedStoryResult {
  title: string;
  target_grade: string;
  category: string;
  character_sheet: string;
  paragraphs: Array<{
    id: string;
    text: string;
    imagePrompt: string;
  }>;
  providerUsed: string;
}

function buildStoryPrompt(topic: string, length: StoryLength): string {
  const paragraphRange =
    length === "short"
      ? "3 إلى 4 فقرات (كل فقرة 3-4 جمل قصيرة)"
      : length === "medium"
      ? "5 إلى 6 فقرات (كل فقرة 3-5 جمل)"
      : "7 إلى 9 فقرات (كل فقرة 4-5 جمل)";

  return `أنت أديب أطفال ومربٍ إسلامي وخبير في علاج ضعف القراءة باللغة العربية لطلبة المرحلة الأساسية والمتوسطة.

المطلوب:
تأليف قصة قصيرة تربوية وممتعة وهادفة حول الموضوع التالي:
"${topic}"

الطول المطلوب: ${paragraphRange}.

شروط صارمة جداً:
1. **التشكيل الكامل والدقيق (الحركات):** يجب أن تكون كل كلمة في عنوان القصة وفقراتها مشكّلة تشكيلاً كاملاً ودقيقاً وصحيحاً نحوياً وإملائياً (الفتحة، الضمة، الكسرة، السكون، الشدة، التنوين) لأن القصة مخصصة لتدريب الطلاب ضعيفي القراءة على النطق السليم.
2. **جودة الأسلوب:** جمل واضحة، إيقاع جميل، مشوقة ومسلية، وتغرس قيمة تربوية أو أخلاقية نبيلة.
3. **اتساق الشخصيات في الصور (Character Consistency):**
   - اكتب في حقل "character_sheet" وصفاً بصرياً ثابتاً ودقيقاً باللغة الإنجليزية للشخصية أو الشخصيات الرئيسية (العمر، لون البشرة، لون وشكل الشعر، الملابس والألوان المحددة، وأسلوب الرسم: "Warm storybook watercolor and digital children's book illustration, soft lighting, expressive friendly faces, no text").
   - لكل فقرة، اكتب في حقل "imagePrompt" وصفاً باللغة الإنجليزية يصف مشهد هذه الفقرة تحديداً مع تكرار نفس سمات الشخصية المذكورة في character_sheet حتى تبقى الشخصية متطابقة في كل الصور!
4. اختر الصف الأنسب للقصة من: ("الصف الأول" إلى "الصف التاسع").
5. اختر تصنيف القصة الأنسب من: ("إسلامية"، "تربوية"، "أخلاقية"، "علمية"، "اجتماعية"، "تاريخية").

أخرج النتيجة بصيغة JSON صالحة فقط بالشكل التالي:
{
  "title": "عُنْوَانُ الْقِصَّةِ بِالتَّشْكِيلِ",
  "target_grade": "الصف الثالث",
  "category": "تربوية",
  "character_sheet": "Detailed English character description and consistent art style...",
  "paragraphs": [
    {
      "text": "نَصُّ الْفِقْرَةِ الْأُولَى مُشَكَّلاً بِالْكَامِلِ وَبِدِقَّةٍ...",
      "imagePrompt": "Scene description in English matching this exact paragraph and keeping the exact character appearance..."
    }
  ]
}`;
}

async function callGeminiText(apiKey: string, prompt: string): Promise<unknown> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        responseMimeType: "application/json",
      },
    }),
  });
  if (!res.ok) {
    throw new Error(`Gemini error (${res.status}): ${await res.text()}`);
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error("استجابة فارغة من Gemini");
  return extractJsonObject(text);
}

export async function generateDiacritizedStory(params: {
  topic: string;
  length: StoryLength;
  teacherKeys?: AiKeys;
}): Promise<GeneratedStoryResult> {
  const keys = resolveKeys(params.teacherKeys);
  const prompt = buildStoryPrompt(params.topic, params.length);
  const errors: string[] = [];

  const formatResult = (raw: unknown, providerUsed: string): GeneratedStoryResult => {
    const obj = raw as Record<string, unknown>;
    const paras = Array.isArray(obj.paragraphs)
      ? obj.paragraphs.map((p: Record<string, unknown>) => ({
          id: nanoid(8),
          text: String(p.text || "").trim(),
          imagePrompt: String(p.imagePrompt || "").trim(),
        }))
      : [];
    if (paras.length === 0) throw new Error("لم يتم توليد فقرات للقصة");
    return {
      title: String(obj.title || params.topic).trim(),
      target_grade: String(obj.target_grade || "الصف الثالث").trim(),
      category: String(obj.category || "تربوية").trim(),
      character_sheet: String(obj.character_sheet || "").trim(),
      paragraphs: paras,
      providerUsed,
    };
  };

  if (keys.gemini) {
    try {
      const raw = await callGeminiText(keys.gemini, prompt);
      return formatResult(raw, "Google Gemini");
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  if (keys.groq) {
    try {
      const raw = await callOpenAiCompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        keys.groq,
        "llama-3.3-70b-versatile",
        prompt
      );
      return formatResult(raw, "Groq");
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  if (keys.openrouter) {
    try {
      const raw = await callOpenAiCompatible(
        "https://openrouter.ai/api/v1/chat/completions",
        keys.openrouter,
        "meta-llama/llama-3.3-70b-instruct:free",
        prompt
      );
      return formatResult(raw, "OpenRouter");
    } catch (err) {
      errors.push(err instanceof Error ? err.message : String(err));
    }
  }

  throw new Error(
    errors.length > 0
      ? `فشل توليد القصة: ${errors.join(" | ")}`
      : "يرجى إضافة مفتاح Gemini أو Groq في الإعدادات لتوليد القصص بالذكاء الاصطناعي."
  );
}

// ============================================================================
// 3. توليد صور القصة المتناسقة الشخصيات (مجاني بدون مفتاح عبر Pollinations)
// ============================================================================

export async function generateConsistentImageBuffer(params: {
  characterSheet: string;
  scenePrompt: string;
  seed: number;
}): Promise<Buffer> {
  const fullPrompt = `${params.characterSheet ? `${params.characterSheet}. ` : ""}${params.scenePrompt}. Warm children's book illustration, consistent character design, vibrant gentle colors, high quality, NO text, NO letters, NO watermark.`;

  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(
    fullPrompt
  )}?width=768&height=512&seed=${params.seed}&nologo=true&model=flux`;

  const res = await fetch(url, { method: "GET" });
  if (!res.ok) {
    throw new Error(`فشل توليد الصورة (${res.status})`);
  }
  const arrayBuffer = await res.arrayBuffer();
  return Buffer.from(arrayBuffer);
}
