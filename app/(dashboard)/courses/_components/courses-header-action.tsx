"use client";

import { useUserRole } from "../../_components/user-role-context";
import { CreateCourseModal } from "./create-course-modal";
import { JoinCourseModal } from "./join-course-modal";

export function CoursesHeaderAction() {
  const role = useUserRole();

  if (role === "LECTURER") {
    return <CreateCourseModal />;
  }

  if (role === "STUDENT") {
    return <JoinCourseModal />;
  }

  return null;
}
