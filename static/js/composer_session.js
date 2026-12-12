const storageKey = "post-composer-session";
const version = 1;
const threadIdPattern = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

function readRecord() {
  try {
    return JSON.parse(window.sessionStorage.getItem(storageKey));
  } catch {
    return null;
  }
}

export function readComposerSession(userId) {
  const record = readRecord();
  if (
    !Number.isSafeInteger(userId) ||
    record?.version !== version ||
    record.userId !== userId
  ) {
    return null;
  }

  const {
    threadId, mode, configuration, review, editor, generationRequest, publishUncertain,
  } = record;
  if (
    (threadId !== null && (typeof threadId !== "string" || !threadIdPattern.test(threadId))) ||
    !["manual", "ai"].includes(mode) ||
    ![null, "start", "resume"].includes(generationRequest) ||
    (generationRequest === "resume" && !threadId) ||
    typeof publishUncertain !== "boolean" ||
    typeof configuration?.edited !== "boolean" ||
    ![configuration.topic, configuration.tone, configuration.audience, configuration.wordLimit].every(
      (value) => typeof value === "string",
    ) ||
    typeof editor?.title !== "string" || typeof editor.content !== "string" ||
    (editor.threadId !== null && (!threadId || editor.threadId !== threadId))
  ) {
    return null;
  }

  if (
    review !== null && (
      !threadId || !["research_review", "draft_review"].includes(review?.stage) ||
      typeof review.interruptId !== "string" || !review.interruptId ||
      typeof review.feedback !== "string" || review.feedback.length > 1000
    )
  ) {
    return null;
  }

  return { threadId, mode, configuration, review, editor, generationRequest, publishUncertain };
}

export function writeComposerSession(userId, session) {
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify({ ...session, version, userId }));
  } catch {
    // In-memory composition still works if storage is blocked or full.
  }
}

export function clearComposerSession(userId) {
  try {
    if (userId === undefined || readRecord()?.userId === userId) {
      window.sessionStorage.removeItem(storageKey);
    }
  } catch {
    // Storage may be unavailable.
  }
}
