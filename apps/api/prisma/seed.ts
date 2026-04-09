import bcrypt from "bcryptjs";
import { PrismaClient, UserRole } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("Admin123!", 10);

  await prisma.user.upsert({
    where: { email: "admin@crm.local" },
    update: {
      fullName: "Demo Admin",
      role: UserRole.admin,
      passwordHash,
    },
    create: {
      email: "admin@crm.local",
      passwordHash,
      fullName: "Demo Admin",
      role: UserRole.admin,
    },
  });
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
