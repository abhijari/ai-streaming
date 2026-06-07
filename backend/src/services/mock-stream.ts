const MOCK_RESPONSE =
  "Hello there how can I help you today? I am a mocked streaming assistant.";

const MOCK_CHUNKS = MOCK_RESPONSE.split(" ");

export async function* mockTokenStream(): AsyncGenerator<string> {
  let accumulated = "";
  for (const word of MOCK_CHUNKS) {
    accumulated = accumulated ? `${accumulated} ${word}\n` : word + "\n";
    yield accumulated;
    await delay(220);
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
