// /functions/essay.js
// Cloudflare Pages Functions 用の英作文添削 API

export const onRequestPost = async ({ request, env }) => {
  try {
    // フロントから送られてきた JSON を読む
    const { prompt, essay, name } = await request.json();

    if (!prompt || !essay) {
      return new Response(
        JSON.stringify({ error: "prompt と essay は必須です。" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
    }

    const systemMessage = `
あなたは英語の採点官である。

以下の英作文について、次の手順に厳密に従い、日本語で出力せよ。

【基本方針】
- 評価対象はTOEFLのライティング基準に準拠する。
- 文法・語法・スペルミスなど、TOEFLで減点される要素のみを厳格に指摘せよ。
- 許容される表現のバリエーションやスタイルの違いは訂正してはならない。
- 誤りを訂正する際には、必ず明確な文法的・語法的な根拠を説明せよ。
- 内容が十分に良い場合は「内容は十分に良い」と明記せよ。
- 誤りが存在しない場合は「誤りは見つからなかった」と明記せよ。
- 説明はすべて「丁寧なである調」で書くこと（です・ます調は禁止）。

【出力形式】
1. CEFRレベル(A1〜C2)を判定せよ。
2. TOEFLライティング基準に基づき、10点満点で採点せよ。
3. 文法・語法・単語・表現の誤りを、すべて漏れなく以下の順で記述せよ:
   【誤りのある元の文(英語)】
   【訂正文(英語)】
   【なぜ間違いなのか(日本語で丁寧に説明)】
4. 接続詞や接続副詞について:
   - 適切に使用されているかを評価せよ。
   - 誤用されている場合は、どこがどう誤っているかを示せ。
5. 内容と論理展開(Introduction → Body → Conclusion)の自然さを評価し、
   必要があれば改善案を提案せよ。
6. 模範解答を140〜160語以内で英語で作成せよ。
    `.trim();

    const userMessage = `
【お題】
${prompt}

【英作文】
${essay}
${name ? `\n【名前】${name}` : ""}
    `.trim();

    // OpenAI API を呼び出す
    const apiKey = env.OPENAI_API_KEY;
    if (!apiKey) {
      return new Response(
        JSON.stringify({ error: "OPENAI_API_KEY が設定されていません。" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4.1-mini", // ここは使いたいモデル名に合わせて変更可
        messages: [
          { role: "system", content: systemMessage },
          { role: "user", content: userMessage },
        ],
      }),
    });

    if (!response.ok) {
      const text = await response.text();
      return new Response(
        JSON.stringify({ error: "OpenAI API エラー", detail: text }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const data = await response.json();
    const result = data.choices?.[0]?.message?.content ?? "";

    return new Response(
      JSON.stringify({ result }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "サーバー側でエラーが発生しました。", detail: String(err) }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
};