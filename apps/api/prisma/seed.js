import { PrismaClient, UserRole } from "@prisma/client";
const prisma = new PrismaClient();
async function main() {
    await prisma.user.upsert({
        where: { email: "admin@crm.local" },
        update: {},
        create: {
            email: "admin@crm.local",
            passwordHash: "replace-with-bcrypt-hash",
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
