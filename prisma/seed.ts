import { faker } from "@faker-js/faker";
import { createClient } from "@supabase/supabase-js";

import { UserRole } from "../src/generated/prisma/client";

faker.seed(2026);

const dueDate = new Date();
dueDate.setUTCDate(dueDate.getUTCDate() + 14);
dueDate.setUTCHours(23, 59, 59, 0);

const dayInMs = 24 * 60 * 60 * 1000;

export const seedUsers = [
  {
    email: "lecturer@example.com",
    fullName: faker.person.fullName(),
    role: UserRole.LECTURER,
  },
  {
    email: "student.one@example.com",
    fullName: faker.person.fullName(),
    role: UserRole.STUDENT,
  },
  {
    email: "student.two@example.com",
    fullName: faker.person.fullName(),
    role: UserRole.STUDENT,
  },
  {
    email: "student.three@example.com",
    fullName: faker.person.fullName(),
    role: UserRole.STUDENT,
  },
];

export const seedCourses = [
  {
    title: faker.company.catchPhrase(),
    code: "CS101",
    joinCode: "CS101A",
    description: faker.lorem.paragraph(),
    lecturerEmail: seedUsers[0].email,
  },
];

export const seedEnrollments = seedUsers.slice(1).map((student) => ({
  courseJoinCode: seedCourses[0].joinCode,
  studentEmail: student.email,
}));

export const seedAssignments = [
  {
    courseJoinCode: seedCourses[0].joinCode,
    title: faker.commerce.department(),
    instructions: faker.lorem.sentences(2),
    maxScore: 100,
    rubricJson: ["Clarity", "Technical accuracy", "Examples"],
    dueDate,
  },
];

export const seedSubmissions = [
  {
    assignmentTitle: seedAssignments[0].title,
    studentEmail: seedUsers[1].email,
    fileUrl: "submissions/graded-algorithm-analysis.pdf",
    fileName: "graded-algorithm-analysis.pdf",
    notes: "Includes complexity comparisons.",
    score: 90,
    rubricScoresJson: [90, 90, 90],
    feedback: "Strong work.",
    submittedAt: new Date(dueDate.getTime() - dayInMs),
    gradedAt: new Date(dueDate.getTime() + dayInMs),
  },
  {
    assignmentTitle: seedAssignments[0].title,
    studentEmail: seedUsers[2].email,
    fileUrl: "submissions/on-time-algorithm-analysis.pdf",
    fileName: "on-time-algorithm-analysis.pdf",
    notes: "Submitted before the deadline.",
    submittedAt: new Date(dueDate.getTime() - 6 * 60 * 60 * 1000),
  },
  {
    assignmentTitle: seedAssignments[0].title,
    studentEmail: seedUsers[3].email,
    fileUrl: "submissions/late-algorithm-analysis.pdf",
    fileName: "late-algorithm-analysis.pdf",
    notes: "Submitted after the deadline.",
    submittedAt: new Date(dueDate.getTime() + 60 * 60 * 1000),
  },
];

function getRequiredEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is required to seed demo users`);
  }

  return value;
}

function createSupabaseAdminClient() {
  return createClient(
    getRequiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
    getRequiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
    {
      auth: {
        autoRefreshToken: false,
        detectSessionInUrl: false,
        persistSession: false,
      },
    },
  );
}

async function findAuthUserByEmail(
  supabase: ReturnType<typeof createSupabaseAdminClient>,
  email: string,
) {
  const perPage = 1000;

  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({
      page,
      perPage,
    });

    if (error) {
      throw new Error(`Could not list Supabase Auth users: ${error.message}`);
    }

    const user = data.users.find(
      (candidate) => candidate.email?.toLowerCase() === email.toLowerCase(),
    );

    if (user) {
      return user;
    }

    if (data.users.length < perPage) {
      return null;
    }
  }
}

async function main() {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to seed demo data in production");
  }

  const { prisma } = await import("../src/lib/prisma");

  try {
    const supabase = createSupabaseAdminClient();
    const password = getRequiredEnv("DEV_SEED_USER_PASSWORD");

    if (password.length < 8) {
      throw new Error("DEV_SEED_USER_PASSWORD must contain at least 8 characters");
    }

    const usersByEmail = new Map<
      string,
      { id: string; email: string; fullName: string; role: UserRole }
    >();

    for (const user of seedUsers) {
      let authUser = await findAuthUserByEmail(supabase, user.email);

      if (!authUser) {
        const { data, error } = await supabase.auth.admin.createUser({
          email: user.email,
          password,
          email_confirm: true,
          user_metadata: {
            fullName: user.fullName,
            role: user.role,
          },
        });

        if (error) {
          throw new Error(`Could not create Supabase Auth user ${user.email}: ${error.message}`);
        }

        authUser = data.user;
      }

      const existingProfile = await prisma.user.findUnique({
        where: { email: user.email },
      });

      if (existingProfile && existingProfile.id !== authUser.id) {
        throw new Error(
          `MySQL profile ${user.email} has a different ID than its Supabase Auth user; reconcile the profile before reseeding`,
        );
      }

      const profile = await prisma.user.upsert({
        where: { id: authUser.id },
        update: {
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
        create: {
          id: authUser.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
        },
      });

      usersByEmail.set(user.email, profile);
    }

    const coursesByJoinCode = new Map<string, { id: string }>();

    for (const course of seedCourses) {
      const lecturer = usersByEmail.get(course.lecturerEmail);

      if (!lecturer) {
        throw new Error(`Missing seeded lecturer ${course.lecturerEmail}`);
      }

      const savedCourse = await prisma.course.upsert({
        where: { joinCode: course.joinCode },
        update: {
          title: course.title,
          code: course.code,
          description: course.description,
          lecturerId: lecturer.id,
        },
        create: {
          title: course.title,
          code: course.code,
          joinCode: course.joinCode,
          description: course.description,
          lecturerId: lecturer.id,
        },
      });

      coursesByJoinCode.set(course.joinCode, savedCourse);
    }

    for (const enrollment of seedEnrollments) {
      const course = coursesByJoinCode.get(enrollment.courseJoinCode);
      const student = usersByEmail.get(enrollment.studentEmail);

      if (!course || !student) {
        throw new Error("Missing seeded course or student for enrollment");
      }

      await prisma.enrollment.upsert({
        where: {
          courseId_studentId: {
            courseId: course.id,
            studentId: student.id,
          },
        },
        update: {},
        create: {
          courseId: course.id,
          studentId: student.id,
        },
      });
    }

    const assignmentsByKey = new Map<string, { id: string; courseId: string }>();

    for (const assignment of seedAssignments) {
      const course = coursesByJoinCode.get(assignment.courseJoinCode);

      if (!course) {
        throw new Error(`Missing seeded course ${assignment.courseJoinCode} for assignment`);
      }

      const assignmentData = {
        title: assignment.title,
        instructions: assignment.instructions,
        maxScore: assignment.maxScore,
        rubricJson: assignment.rubricJson,
        dueDate: assignment.dueDate,
      };
      const existingAssignment = await prisma.assignment.findFirst({
        where: {
          courseId: course.id,
          title: assignment.title,
        },
      });
      const savedAssignment = existingAssignment
        ? await prisma.assignment.update({
            where: { id: existingAssignment.id },
            data: assignmentData,
          })
        : await prisma.assignment.create({
            data: {
              ...assignmentData,
              courseId: course.id,
            },
          });

      assignmentsByKey.set(`${assignment.courseJoinCode}:${assignment.title}`, {
        id: savedAssignment.id,
        courseId: course.id,
      });
    }

    for (const submission of seedSubmissions) {
      const assignment = assignmentsByKey.get(
        `${seedAssignments[0].courseJoinCode}:${submission.assignmentTitle}`,
      );
      const student = usersByEmail.get(submission.studentEmail);

      if (!assignment || !student) {
        throw new Error("Missing seeded assignment or student for submission");
      }

      await prisma.submission.upsert({
        where: {
          assignmentId_studentId: {
            assignmentId: assignment.id,
            studentId: student.id,
          },
        },
        update: {
          fileUrl: submission.fileUrl,
          fileName: submission.fileName,
          notes: submission.notes,
          score: submission.score,
          rubricScoresJson: submission.rubricScoresJson,
          feedback: submission.feedback,
          submittedAt: submission.submittedAt,
          gradedAt: submission.gradedAt,
        },
        create: {
          assignmentId: assignment.id,
          studentId: student.id,
          fileUrl: submission.fileUrl,
          fileName: submission.fileName,
          notes: submission.notes,
          score: submission.score,
          rubricScoresJson: submission.rubricScoresJson,
          feedback: submission.feedback,
          submittedAt: submission.submittedAt,
          gradedAt: submission.gradedAt,
        },
      });
    }
  } finally {
    await prisma.$disconnect();
  }
}

if (!process.env.VITEST) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
}
