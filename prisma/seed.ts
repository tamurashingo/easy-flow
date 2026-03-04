import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";
import * as fs from "fs";
import * as path from "path";
import * as yaml from "yaml";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

interface WorkflowYaml {
  workflow: {
    id: string;
    name: string;
    icon?: string;
    description?: string;
    triggers: string[];
    screens: unknown[];
    steps: unknown[];
    end_screens: string[];
  };
}

async function main() {
  const samplesDir = path.join(__dirname, "..", "samples");
  const files = fs.readdirSync(samplesDir).filter((f) => f.endsWith(".yml"));

  for (const file of files) {
    const content = fs.readFileSync(path.join(samplesDir, file), "utf-8");
    const parsed = yaml.parse(content) as WorkflowYaml;
    const wf = parsed.workflow;

    const idPrefix = wf.id
      .replace(/^wf_/, "")
      .slice(0, 2)
      .toUpperCase();

    await prisma.workflowDefinition.upsert({
      where: { workflowId: wf.id },
      update: {
        name: wf.name,
        icon: wf.icon || null,
        description: wf.description || null,
        definition: wf as unknown as Record<string, unknown>,
        triggers: wf.triggers,
        endScreens: wf.end_screens || [],
        idPrefix,
        status: "ACTIVE",
      },
      create: {
        workflowId: wf.id,
        name: wf.name,
        icon: wf.icon || null,
        description: wf.description || null,
        definition: wf as unknown as Record<string, unknown>,
        triggers: wf.triggers,
        endScreens: wf.end_screens || [],
        idPrefix,
        status: "ACTIVE",
      },
    });

    await prisma.documentSequence.upsert({
      where: { workflowId: wf.id },
      update: {},
      create: { workflowId: wf.id, lastNumber: 0 },
    });

    console.log(`Seeded: ${wf.id} (${wf.name})`);
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
    await pool.end();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    await pool.end();
    process.exit(1);
  });
