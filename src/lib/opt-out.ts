
import fs from "node:fs/promises";
import path from "node:path";

const filePath = path.join(process.cwd(), "data", "opt-outs.json");

type OptOutStore = {
  optedOut: string[];
};

async function readStore(): Promise<OptOutStore> {
  try {
    const content = await fs.readFile(filePath, "utf8");
    const data = JSON.parse(content);

    return {
      optedOut: Array.isArray(data.optedOut) ? data.optedOut : [],
    };
  } catch {
    return { optedOut: [] };
  }
}

export async function isOptedOut(awb: string): Promise<boolean> {
  const store = await readStore();
  return store.optedOut.includes(awb);
}

export async function addOptOut(awb: string): Promise<void> {
  const store = await readStore();

  if (!store.optedOut.includes(awb)) {
    store.optedOut.push(awb);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(
      filePath,
      JSON.stringify(store, null, 2),
      "utf8"
    );
  }
}
