"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import LearnerProfile from "@/models/LearnerProfile";
import { fetchStudents } from "@/lib/students-api";

export function useLearners() {
  const [data, setData] = useState<LearnerProfile[]>([]);
  const [isPending, setIsPending] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const activeRef = useRef(true);

  const refetch = useCallback(async () => {
    setIsPending(true);
    setError(null);
    try {
      const students = await fetchStudents();
      if (activeRef.current) {
        setData(students);
      }
    } catch (err) {
      if (activeRef.current) {
        setError(err instanceof Error ? err : new Error("Failed to load students"));
      }
    } finally {
      if (activeRef.current) {
        setIsPending(false);
      }
    }
  }, []);

  useEffect(() => {
    activeRef.current = true;
    refetch();
    return () => {
      activeRef.current = false;
    };
  }, [refetch]);

  return {
    data,
    isPending,
    isError: error !== null,
    error,
    refetch,
  };
}
