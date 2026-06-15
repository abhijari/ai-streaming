import { gemenai, groqai, openai } from "../lib/models/openAI.js"

type roles = "system" | "user" | "assistant";
export async function* aiStreamResponse(
    message: string,
    history: { role: roles; content: string }[] = []
): AsyncGenerator<string> {

    const model: string = "groq"

    try {

        switch (model) {
            case "openai":
                const stream = await openai.responses.create({
                    model: 'openai-default-preview', // Replace with the appropriate model name
                    input: message,
                    stream: true,
                });

                for await (const event of stream) {
                    console.log("EVENT TYPE:", event.type);
                    if (event.type === "response.output_text.delta") {
                        console.log("Received token:", event.delta);
                        yield event.delta;
                    }
                }

                console.log("STREAM ENDED");
                break;
            case "google":

                // Implement Google AI streaming logic here
                const gemenaiModel = gemenai.getGenerativeModel({ model: "gemini-2.0-flash" });

                const streamGemenai = await gemenaiModel.generateContentStream(message);
                for await (const chunk of streamGemenai.stream) {
                    const text = chunk.text();
                    console.log("Received token:", text);
                    yield text;
                }

                break;
            case 'groq':
                // Implement Groq AI streaming logic here
                const groqStream = await groqai.chat.completions.create({
                    messages: [
                        ...history,
                        { role: "user", content: message }
                    ],
                    model: "llama-3.3-70b-versatile",
                    stream: true,
                });

                for await (const event of groqStream) {
                    const content = event.choices[0]?.delta?.content || "";
                    console.log("Received token:", content);
                    yield content;
                }
                break;

            default:
                throw new Error(`Unsupported model: ${model}`);
        }
    }
    catch (error) {
        console.error("Error in aiStreamResponse:", error);
        throw error;
    }
}