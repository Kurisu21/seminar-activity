import LearnerProfile from "@/models/LearnerProfile";
import endpoints from "@/config/endpoints";

let inflight: Promise<LearnerProfile[]> | null = null;

export async function fetchStudents(): Promise<LearnerProfile[]> {
  if (inflight) {
    return inflight;
  }

  inflight = (async () => {
    const res = await fetch(`${endpoints.base_url}/student/`);
    if (!res.ok) {
      throw new Error(`Failed to load students (${res.status})`);
    }
    const payload = await res.json();
    if (!Array.isArray(payload)) {
      throw new Error("Invalid response from server");
    }
    return payload as LearnerProfile[];
  })();

  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}
