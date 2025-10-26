import { PrismaClient } from '@prisma/client';
import crypto from 'crypto';

const prisma = new PrismaClient();

async function main() {
  // Create or update demo user
  const user = await prisma.user.upsert({
    where: { email: 'demo@example.com' },
    update: {},
    create: {
      email: 'demo@example.com',
      clerkId: 'demo_clerk_id', // required field
      name: 'Demo User',
      companyName: 'Demo Co',
      planTier: 'STARTER',
    },
  });

  // Create a project
  const project = await prisma.project.create({
    data: {
      userId: user.id,
      name: 'Demo Project',
    },
  });

  // Create a collect widget
  const collectWidget = await prisma.widget.create({
    data: {
      projectId: project.id,
      type: 'COLLECT', // required enum
      variant: 'FORM', // required enum
      publicKey: crypto.randomBytes(8).toString('hex'),
    },
  });

  // Create a display widget
  const displayWidget = await prisma.widget.create({
    data: {
      projectId: project.id,
      type: 'DISPLAY',
      variant: 'CAROUSEL',
      publicKey: crypto.randomBytes(8).toString('hex'),
    },
  });

  console.log('Seed complete.');
  console.log(`Project ID: ${project.id}`);
  console.log(`Collect Widget Key: ${collectWidget.publicKey}`);
  console.log(`Display Widget Key: ${displayWidget.publicKey}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());