import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const user = await prisma.user.upsert({
    where: { id: process.env.DEFAULT_USER_ID ?? "demo-user" },
    update: {},
    create: { id: process.env.DEFAULT_USER_ID ?? "demo-user" },
  });

  console.log(`Seeded demo user: ${user.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
