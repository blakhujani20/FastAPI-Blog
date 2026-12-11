import { authFetch } from "/static/js/auth.js";
import { getErrorMessage, hideModal, showModal } from "/static/js/utils.js";

let isInitialized = false;

function getSafeHttpUrl(rawUrl) {
  if (typeof rawUrl !== "string") {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.href;
    }
  } catch {
    return null;
  }

  return null;
}

async function safeReadJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export function initPostComposer() {
  if (isInitialized) {
    return;
  }

  const createModalEl = document.getElementById("createPostModal");
  const closeBtn = document.getElementById("createPostCloseBtn");
  const modeManualBtn = document.getElementById("composerModeManualBtn");
  const modeAiBtn = document.getElementById("composerModeAiBtn");

  // Manual pane elements
  const manualPane = document.getElementById("manualComposerPane");
  const manualFooter = document.getElementById("manualComposerFooter");
  const manualCancelBtn = document.getElementById("manualCancelBtn");
  const createForm = document.getElementById("createPostForm");
  const manualErrorAlert = document.getElementById("createPostError");
  const manualSubmitBtn = document.getElementById("createPostSubmitBtn");

  // AI pane elements
  const aiPane = document.getElementById("aiComposerPane");
  const stepperItems = Array.from(
    document.querySelectorAll("#aiComposerPane [data-ai-step]"),
  );
  const aiAlert = document.getElementById("aiAlert");
  const aiAlertMessage = document.getElementById("aiAlertMessage");
  const aiAlertActions = document.getElementById("aiAlertActions");
  const aiRefreshStatusBtn = document.getElementById("aiRefreshStatusBtn");
  const aiLoadingState = document.getElementById("aiLoadingState");
  const aiLoadingText = document.getElementById("aiLoadingText");

  // AI config view
  const aiConfigView = document.getElementById("aiConfigView");
  const aiConfigFooter = document.getElementById("aiConfigFooter");
  const aiConfigForm = document.getElementById("aiConfigForm");
  const aiTopicInput = document.getElementById("aiTopic");
  const aiToneInput = document.getElementById("aiTone");
  const aiAudienceInput = document.getElementById("aiAudience");
  const aiWordLimitInput = document.getElementById("aiWordLimit");
  const aiTonePresets = Array.from(
    document.querySelectorAll(".ai-tone-preset"),
  );
  const aiConfigCancelBtn = document.getElementById("aiConfigCancelBtn");
  const aiStartGenerationBtn = document.getElementById("aiStartGenerationBtn");

  // AI research review view
  const aiResearchReviewView = document.getElementById("aiResearchReviewView");
  const aiResearchFooter = document.getElementById("aiResearchFooter");
  const aiResearchRevisionsBadge = document.getElementById(
    "aiResearchRevisionsBadge",
  );
  const aiResearchContent = document.getElementById("aiResearchContent");
  const aiResearchSources = document.getElementById("aiResearchSources");
  const aiResearchFeedback = document.getElementById("aiResearchFeedback");
  const aiResearchFeedbackCount = document.getElementById(
    "aiResearchFeedbackCount",
  );
  const aiResearchRevisionNote = document.getElementById(
    "aiResearchRevisionNote",
  );
  const aiCancelResearchBtn = document.getElementById("aiCancelResearchBtn");
  const aiReviseResearchBtn = document.getElementById("aiReviseResearchBtn");
  const aiApproveResearchBtn = document.getElementById("aiApproveResearchBtn");

  // AI draft preview view (Milestone 2 read-only preview)
  const aiDraftPreviewView = document.getElementById("aiDraftPreviewView");
  const aiDraftPreviewFooter = document.getElementById("aiDraftPreviewFooter");
  const aiDraftRevisionsBadge = document.getElementById(
    "aiDraftRevisionsBadge",
  );
  const aiDraftPreviewTitle = document.getElementById("aiDraftPreviewTitle");
  const aiDraftPreviewContent = document.getElementById(
    "aiDraftPreviewContent",
  );
  const aiDraftCloseBtn = document.getElementById("aiDraftCloseBtn");

  if (
    !createModalEl ||
    !closeBtn ||
    !modeManualBtn ||
    !modeAiBtn ||
    !manualPane ||
    !manualFooter ||
    !createForm ||
    !manualErrorAlert ||
    !manualSubmitBtn ||
    !aiPane ||
    !aiAlert ||
    !aiAlertMessage ||
    !aiAlertActions ||
    !aiRefreshStatusBtn ||
    !aiLoadingState ||
    !aiLoadingText ||
    !aiConfigView ||
    !aiConfigFooter ||
    !aiConfigForm ||
    !aiTopicInput ||
    !aiToneInput ||
    !aiAudienceInput ||
    !aiWordLimitInput ||
    !aiStartGenerationBtn ||
    !aiResearchReviewView ||
    !aiResearchFooter ||
    !aiResearchRevisionsBadge ||
    !aiResearchContent ||
    !aiResearchSources ||
    !aiResearchFeedback ||
    !aiResearchFeedbackCount ||
    !aiResearchRevisionNote ||
    !aiCancelResearchBtn ||
    !aiReviseResearchBtn ||
    !aiApproveResearchBtn ||
    !aiDraftPreviewView ||
    !aiDraftPreviewFooter ||
    !aiDraftRevisionsBadge ||
    !aiDraftPreviewTitle ||
    !aiDraftPreviewContent
  ) {
    return;
  }

  isInitialized = true;

  let isInFlight = false;
  let allowProgrammaticHide = false;

  const aiState = {
    mode: "manual",
    view: "configure",
    threadId: null,
    stage: null,
    interruptId: null,
    research: "",
    sources: [],
    remainingRevisions: 0,
    draftTitle: "",
    draftContent: "",
    draftRemainingRevisions: null,
  };

  const showManualError = (message) => {
    manualErrorAlert.textContent = message;
    manualErrorAlert.classList.remove("d-none");
  };

  const clearManualError = () => {
    manualErrorAlert.textContent = "";
    manualErrorAlert.classList.add("d-none");
  };

  const showAiAlert = (variant, message, { showRefresh = false } = {}) => {
    aiAlert.className = `alert alert-${variant}`;
    aiAlertMessage.textContent = message;
    if (showRefresh && aiState.threadId) {
      aiAlertActions.classList.remove("d-none");
    } else {
      aiAlertActions.classList.add("d-none");
    }
  };

  const clearAiAlert = () => {
    aiAlert.className = "alert alert-danger d-none";
    aiAlertMessage.textContent = "";
    aiAlertActions.classList.add("d-none");
  };

  const updateFeedbackCounter = () => {
    aiResearchFeedbackCount.textContent = `${aiResearchFeedback.value.length} / 1000`;
  };

  const updateStepper = (activeStep) => {
    const order = ["configure", "research", "draft"];
    const activeIndex = order.indexOf(activeStep);

    for (const item of stepperItems) {
      const stepName = item.dataset.aiStep;
      const idx = order.indexOf(stepName);
      item.classList.remove("is-active", "is-complete");
      item.removeAttribute("aria-current");

      if (idx === activeIndex) {
        item.classList.add("is-active");
        item.setAttribute("aria-current", "step");
      } else if (idx >= 0 && idx < activeIndex) {
        item.classList.add("is-complete");
      }
    }
  };

  const syncModalFooters = () => {
    manualFooter.classList.add("d-none");
    aiConfigFooter.classList.add("d-none");
    aiResearchFooter.classList.add("d-none");
    aiDraftPreviewFooter.classList.add("d-none");

    if (aiState.mode === "manual") {
      manualFooter.classList.remove("d-none");
      return;
    }

    if (aiState.view === "configure") {
      aiConfigFooter.classList.remove("d-none");
    } else if (aiState.view === "research_review") {
      aiResearchFooter.classList.remove("d-none");
    } else if (aiState.view === "draft_preview") {
      aiDraftPreviewFooter.classList.remove("d-none");
    }
  };

  const setAiView = (view) => {
    aiState.view = view;
    aiConfigView.classList.toggle("d-none", view !== "configure");
    aiResearchReviewView.classList.toggle(
      "d-none",
      view !== "research_review",
    );
    aiDraftPreviewView.classList.toggle("d-none", view !== "draft_preview");

    if (view === "configure") {
      updateStepper("configure");
    } else if (view === "research_review") {
      updateStepper("research");
    } else if (view === "draft_preview") {
      updateStepper("draft");
    }

    syncModalFooters();
  };

  const setMode = (mode, { force = false } = {}) => {
    if (isInFlight && !force) {
      return;
    }

    aiState.mode = mode;
    const isManual = mode === "manual";

    manualPane.classList.toggle("d-none", !isManual);
    aiPane.classList.toggle("d-none", isManual);

    modeManualBtn.classList.toggle("btn-primary", isManual);
    modeManualBtn.classList.toggle("btn-outline-primary", !isManual);
    modeManualBtn.setAttribute("aria-pressed", String(isManual));

    modeAiBtn.classList.toggle("btn-primary", !isManual);
    modeAiBtn.classList.toggle("btn-outline-primary", isManual);
    modeAiBtn.setAttribute("aria-pressed", String(!isManual));

    syncModalFooters();
  };

  const syncActionStates = () => {
    closeBtn.disabled = isInFlight;
    modeManualBtn.disabled = isInFlight;
    modeAiBtn.disabled = isInFlight;

    if (manualCancelBtn) manualCancelBtn.disabled = isInFlight;
    manualSubmitBtn.disabled = isInFlight;
    manualSubmitBtn.textContent =
      isInFlight && aiState.mode === "manual" ? "Posting..." : "Post";

    if (aiConfigCancelBtn) aiConfigCancelBtn.disabled = isInFlight;
    aiStartGenerationBtn.disabled = isInFlight;
    for (const presetBtn of aiTonePresets) {
      presetBtn.disabled = isInFlight;
    }

    aiCancelResearchBtn.disabled = isInFlight;
    aiApproveResearchBtn.disabled = isInFlight;
    aiReviseResearchBtn.disabled =
      isInFlight || aiState.remainingRevisions <= 0;

    aiRefreshStatusBtn.disabled = isInFlight;
    if (aiDraftCloseBtn) aiDraftCloseBtn.disabled = isInFlight;
  };

  const setInFlight = (inFlight, loadingMessage = "") => {
    isInFlight = inFlight;

    if (inFlight && loadingMessage) {
      aiLoadingText.textContent = loadingMessage;
      aiLoadingState.classList.remove("d-none");
    } else {
      aiLoadingText.textContent = "";
      aiLoadingState.classList.add("d-none");
    }

    syncActionStates();
  };

  const clearAiSession = () => {
    aiState.threadId = null;
    aiState.stage = null;
    aiState.interruptId = null;
    aiState.research = "";
    aiState.sources = [];
    aiState.remainingRevisions = 0;
    aiState.draftTitle = "";
    aiState.draftContent = "";
    aiState.draftRemainingRevisions = null;

    aiResearchContent.textContent = "";
    aiResearchSources.replaceChildren();
    aiResearchFeedback.value = "";
    updateFeedbackCounter();
    aiResearchRevisionNote.textContent = "";
    aiResearchRevisionsBadge.textContent = "";

    aiDraftPreviewTitle.textContent = "";
    aiDraftPreviewContent.textContent = "";
    aiDraftRevisionsBadge.textContent = "";

    setAiView("configure");
    syncActionStates();
  };

  const renderResearchReview = (data, { preserveFeedback = false } = {}) => {
    aiState.threadId = data.thread_id;
    aiState.stage = data.stage;
    aiState.interruptId = data.interrupt_id;
    aiState.research = data.research || "";
    aiState.sources = Array.isArray(data.sources) ? data.sources : [];
    aiState.remainingRevisions =
      typeof data.remaining_revisions === "number"
        ? Math.max(0, data.remaining_revisions)
        : 0;

    aiResearchContent.textContent = aiState.research;

    aiResearchSources.replaceChildren();
    if (aiState.sources.length === 0) {
      const emptyItem = document.createElement("li");
      emptyItem.className = "list-group-item text-body-secondary";
      emptyItem.textContent = "No external sources listed.";
      aiResearchSources.appendChild(emptyItem);
    } else {
      for (const rawUrl of aiState.sources) {
        const item = document.createElement("li");
        item.className = "list-group-item";

        const safeHref = getSafeHttpUrl(rawUrl);
        if (safeHref) {
          const link = document.createElement("a");
          link.href = safeHref;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = rawUrl;
          item.appendChild(link);
        } else {
          const span = document.createElement("span");
          span.className = "text-body-secondary";
          span.textContent = String(rawUrl);
          item.appendChild(span);
        }

        aiResearchSources.appendChild(item);
      }
    }

    aiResearchRevisionsBadge.textContent = `Revisions left: ${aiState.remainingRevisions}`;
    aiResearchRevisionNote.textContent =
      aiState.remainingRevisions > 0
        ? `Feedback is used when clicking Revise Research (${aiState.remainingRevisions} revision${aiState.remainingRevisions === 1 ? "" : "s"} remaining).`
        : "No research revisions remaining. Approve to write the draft or cancel.";

    if (!preserveFeedback) {
      aiResearchFeedback.value = "";
      updateFeedbackCounter();
    }

    setAiView("research_review");
    syncActionStates();
  };

  const renderDraftPreview = (data) => {
    aiState.threadId = data.thread_id;
    aiState.stage = data.stage;
    aiState.interruptId = data.interrupt_id || null;
    aiState.draftTitle = data.draft_title || "";
    aiState.draftContent = data.draft_content || "";
    aiState.draftRemainingRevisions =
      typeof data.remaining_revisions === "number"
        ? Math.max(0, data.remaining_revisions)
        : null;

    aiDraftPreviewTitle.textContent = aiState.draftTitle;
    aiDraftPreviewContent.textContent = aiState.draftContent;
    aiDraftRevisionsBadge.textContent =
      aiState.draftRemainingRevisions !== null
        ? `Revisions left: ${aiState.draftRemainingRevisions}`
        : "Accepted";

    setAiView("draft_preview");
    syncActionStates();
  };

  const applyAiResponse = (data, { preserveFeedback = false } = {}) => {
    if (!data || typeof data.stage !== "string") {
      showAiAlert(
        "danger",
        "Received an unexpected response from the AI service.",
        { showRefresh: Boolean(aiState.threadId) },
      );
      return;
    }

    if (data.stage === "research_review") {
      renderResearchReview(data, { preserveFeedback });
      return;
    }

    if (data.stage === "draft_review" || data.stage === "accepted") {
      renderDraftPreview(data);
      return;
    }

    if (data.stage === "cancelled") {
      clearAiSession();
      clearAiAlert();
      setMode("manual", { force: true });
      return;
    }

    showAiAlert(
      "danger",
      "Received an unsupported workflow stage from the server.",
      { showRefresh: Boolean(aiState.threadId) },
    );
  };

  const syncLatestGenerationState = async ({
    loadingMessage = "Syncing latest generation state...",
    noticeMessage = null,
    unchangedNoticeMessage = null,
  } = {}) => {
    if (!aiState.threadId) {
      return false;
    }

    const threadId = aiState.threadId;
    const previousStage = aiState.stage;
    const previousInterruptId = aiState.interruptId;
    setInFlight(true, loadingMessage);

    try {
      const response = await authFetch(`/api/ai/generations/${threadId}`, {
        method: "GET",
      });

      if (!response) {
        return "redirecting";
      }

      if (response.ok) {
        const data = await response.json();
        const sameStage = data.stage === previousStage;
        const stateUnchanged =
          sameStage && (data.interrupt_id || null) === previousInterruptId;

        applyAiResponse(data, { preserveFeedback: sameStage });

        if (data.stage === "cancelled") {
          clearAiAlert();
        } else if (stateUnchanged && unchangedNoticeMessage) {
          showAiAlert("info", unchangedNoticeMessage);
        } else if (!stateUnchanged && noticeMessage) {
          showAiAlert("info", noticeMessage);
        } else {
          clearAiAlert();
        }
        return true;
      }

      if (response.status === 404) {
        clearAiSession();
        showAiAlert(
          "danger",
          "This AI generation session was not found. Please start a new generation.",
        );
        return false;
      }

      if (response.status === 409) {
        showAiAlert(
          "warning",
          "This generation is not currently ready for review. Click Refresh Status to check again.",
          { showRefresh: true },
        );
        return false;
      }

      if (response.status === 503) {
        showAiAlert(
          "danger",
          "AI blog generation is currently unavailable. You can switch to Write Manually to create your post.",
        );
        return false;
      }

      showAiAlert(
        "danger",
        "Unable to retrieve the latest workflow state right now. Your session is preserved — try Refresh Status again.",
        { showRefresh: true },
      );
      return false;
    } catch {
      showAiAlert(
        "warning",
        "Connection interrupted while checking workflow status. Your session is preserved — try Refresh Status again.",
        { showRefresh: true },
      );
      return false;
    } finally {
      setInFlight(false);
    }
  };

  const handleAiErrorResponse = async (response, { hadActiveThread }) => {
    if (response.status === 409 && hadActiveThread && aiState.threadId) {
      await syncLatestGenerationState({
        loadingMessage: "Syncing latest generation state...",
        noticeMessage:
          "Your workflow was updated with the latest state from the server. Review it before continuing.",
        unchangedNoticeMessage:
          "A workflow conflict occurred, and the current review state on the server is unchanged. Review your input and try again.",
      });
      return;
    }

    if (response.status === 404) {
      clearAiSession();
      showAiAlert(
        "danger",
        "This AI generation session was not found. Please start a new generation.",
      );
      return;
    }

    if (response.status === 422) {
      const payload = await safeReadJson(response);
      showAiAlert("danger", getErrorMessage(payload));
      return;
    }

    if (response.status === 503) {
      showAiAlert(
        "danger",
        "AI blog generation is currently unavailable. You can switch to Write Manually to create your post.",
      );
      return;
    }

    if (response.status === 409) {
      showAiAlert(
        "warning",
        "This request could not be completed due to a workflow conflict. Please try again.",
        { showRefresh: Boolean(aiState.threadId) },
      );
      return;
    }

    showAiAlert(
      "danger",
      "The AI service encountered an error while processing your request. Your inputs are preserved — please try again.",
      { showRefresh: Boolean(aiState.threadId) },
    );
  };

  // Prevent accidental dismissal while a request is in flight
  createModalEl.addEventListener("hide.bs.modal", (event) => {
    if (isInFlight && !allowProgrammaticHide) {
      event.preventDefault();
    }
  });

  createModalEl.addEventListener("show.bs.modal", () => {
    clearManualError();
    if (aiState.mode === "ai" && aiState.view === "configure") {
      clearAiAlert();
    }
  });

  // Mode Switcher
  modeManualBtn.addEventListener("click", () => {
    setMode("manual");
  });

  modeAiBtn.addEventListener("click", () => {
    setMode("ai");
  });

  // Tone Preset Buttons
  for (const presetBtn of aiTonePresets) {
    presetBtn.addEventListener("click", () => {
      if (isInFlight) return;
      aiToneInput.value = presetBtn.dataset.tone || "Professional";
    });
  }

  aiResearchFeedback.addEventListener("input", updateFeedbackCounter);

  aiRefreshStatusBtn.addEventListener("click", async () => {
    if (isInFlight || !aiState.threadId) return;
    clearAiAlert();
    await syncLatestGenerationState({
      loadingMessage: "Checking generation status...",
    });
  });

  // Manual Post Submission
  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isInFlight) {
      return;
    }

    clearManualError();

    const formData = new FormData(createForm);
    const postData = Object.fromEntries(formData.entries());

    let redirecting = false;
    setInFlight(true);

    try {
      const response = await authFetch("/api/posts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(postData),
      });

      if (!response) {
        redirecting = true;
        return;
      }

      if (response.ok) {
        const data = await response.json();
        const successMessageEl = document.getElementById("successMessage");
        const successModalEl = document.getElementById("successModal");

        if (successMessageEl) {
          successMessageEl.textContent = `Post "${data.title}" created successfully!`;
        }

        createForm.reset();
        clearManualError();

        if (successModalEl) {
          successModalEl.addEventListener(
            "hidden.bs.modal",
            () => {
              window.location.reload();
            },
            { once: true },
          );
        }

        allowProgrammaticHide = true;
        setInFlight(false);

        if (
          createModalEl.classList.contains("show") &&
          bootstrap.Modal.getInstance(createModalEl)
        ) {
          createModalEl.addEventListener(
            "hidden.bs.modal",
            () => {
              allowProgrammaticHide = false;
              showModal("successModal");
            },
            { once: true },
          );
          hideModal("createPostModal");
        } else {
          allowProgrammaticHide = false;
          showModal("successModal");
        }
      } else {
        const errorPayload = await safeReadJson(response);
        showManualError(
          response.status >= 500
            ? "Could not save your post due to a server error. Please try again."
            : getErrorMessage(errorPayload),
        );
      }
    } catch {
      showManualError(
        "Network error. Please check your connection and try again.",
      );
    } finally {
      if (!redirecting && isInFlight) {
        setInFlight(false);
      }
    }
  });

  // AI Step 1: Start Generation (POST /api/ai/generations)
  aiConfigForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isInFlight) {
      return;
    }

    clearAiAlert();

    const topic = aiTopicInput.value.trim();
    const tone = aiToneInput.value.trim();
    const audience = aiAudienceInput.value.trim();
    const wordLimit = Number.parseInt(aiWordLimitInput.value, 10);

    if (topic.length < 3 || topic.length > 200) {
      showAiAlert("danger", "Topic must be between 3 and 200 characters.");
      aiTopicInput.focus();
      return;
    }
    if (tone.length < 1 || tone.length > 100) {
      showAiAlert("danger", "Tone must be between 1 and 100 characters.");
      aiToneInput.focus();
      return;
    }
    if (audience.length < 1 || audience.length > 200) {
      showAiAlert(
        "danger",
        "Target audience must be between 1 and 200 characters.",
      );
      aiAudienceInput.focus();
      return;
    }
    if (!Number.isInteger(wordLimit) || wordLimit < 100 || wordLimit > 1500) {
      showAiAlert(
        "danger",
        "Target word count must be between 100 and 1500 words.",
      );
      aiWordLimitInput.focus();
      return;
    }

    let redirecting = false;
    setInFlight(true, "Researching your topic and gathering sources...");

    try {
      const response = await authFetch("/api/ai/generations", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          topic,
          tone,
          audience,
          word_limit: wordLimit,
        }),
      });

      if (!response) {
        redirecting = true;
        return;
      }

      if (response.ok) {
        const data = await response.json();
        clearAiAlert();
        applyAiResponse(data);
      } else {
        await handleAiErrorResponse(response, { hadActiveThread: false });
      }
    } catch {
      showAiAlert(
        "warning",
        "Network error while starting generation. The server may have processed your request even though confirmation was not received. Your settings are preserved — check your connection before trying again.",
      );
    } finally {
      if (!redirecting && isInFlight) {
        setInFlight(false);
      }
    }
  });

  // AI Step 2: Research Review Decisions (POST /api/ai/generations/{thread_id}/resume)
  const submitResearchDecision = async (decision) => {
    if (isInFlight || !aiState.threadId || !aiState.interruptId) {
      return;
    }

    clearAiAlert();

    const feedback = aiResearchFeedback.value.trim();

    if (decision === "revise") {
      if (aiState.remainingRevisions <= 0) {
        showAiAlert(
          "warning",
          "No research revisions remaining. You can approve to write the draft or cancel.",
        );
        return;
      }
      if (!feedback) {
        showAiAlert(
          "danger",
          "Please enter feedback describing what should be revised in the research.",
        );
        aiResearchFeedback.focus();
        return;
      }
    }

    if (decision === "revise" && feedback.length > 1000) {
      showAiAlert("danger", "Feedback must be 1000 characters or fewer.");
      aiResearchFeedback.focus();
      return;
    }

    const loadingMessages = {
      approve: "Writing your blog draft...",
      revise: "Revising research with your feedback...",
      cancel: "Cancelling AI generation...",
    };

    let redirecting = false;
    let needsStateSync = false;
    setInFlight(true, loadingMessages[decision] || "Processing decision...");

    try {
      const response = await authFetch(
        `/api/ai/generations/${aiState.threadId}/resume`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            stage: "research_review",
            interrupt_id: aiState.interruptId,
            decision,
            feedback: decision === "revise" ? feedback : "",
          }),
        },
      );

      if (!response) {
        redirecting = true;
        return;
      }

      if (response.ok) {
        const data = await response.json();
        clearAiAlert();
        applyAiResponse(data);
      } else if (response.status === 409 && aiState.threadId) {
        needsStateSync = true;
      } else {
        await handleAiErrorResponse(response, { hadActiveThread: true });
      }
    } catch {
      showAiAlert(
        "warning",
        "Network error while submitting your decision. The server may still be processing it — wait a moment and click Refresh Status to check.",
        { showRefresh: Boolean(aiState.threadId) },
      );
    } finally {
      if (!redirecting && isInFlight) {
        setInFlight(false);
      }
    }

    if (needsStateSync) {
      await syncLatestGenerationState({
        loadingMessage: "Syncing latest generation state...",
        noticeMessage:
          "Your workflow was updated with the latest state from the server. Review it before continuing.",
        unchangedNoticeMessage:
          "A workflow conflict occurred, and the current review state on the server is unchanged. Review your input and try again.",
      });
    }
  };

  aiApproveResearchBtn.addEventListener("click", () => {
    submitResearchDecision("approve");
  });

  aiReviseResearchBtn.addEventListener("click", () => {
    submitResearchDecision("revise");
  });

  aiCancelResearchBtn.addEventListener("click", () => {
    submitResearchDecision("cancel");
  });

  // Initialize default view state
  updateFeedbackCounter();
  setAiView("configure");
  setMode("manual");
}

initPostComposer();
