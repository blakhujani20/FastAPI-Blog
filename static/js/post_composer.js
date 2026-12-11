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
  const manualTitleInput = document.getElementById("title");
  const manualContentInput = document.getElementById("content");
  const manualDraftNotice = document.getElementById("manualDraftNotice");
  const manualDiscardDraftBtn = document.getElementById(
    "manualDiscardDraftBtn",
  );
  const manualErrorAlert = document.getElementById("createPostError");
  const manualActiveAiWarning = document.getElementById(
    "manualActiveAiWarning",
  );
  const manualConfirmPublishBtn = document.getElementById(
    "manualConfirmPublishBtn",
  );
  const manualCancelPublishWarningBtn = document.getElementById(
    "manualCancelPublishWarningBtn",
  );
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
  const aiDiscardInaccessibleSessionBtn = document.getElementById(
    "aiDiscardInaccessibleSessionBtn",
  );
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

  // AI draft review view
  const aiDraftReviewView = document.getElementById("aiDraftReviewView");
  const aiDraftFooter = document.getElementById("aiDraftFooter");
  const aiDraftRevisionsBadge = document.getElementById(
    "aiDraftRevisionsBadge",
  );
  const aiDraftTitle = document.getElementById("aiDraftTitle");
  const aiDraftContent = document.getElementById("aiDraftContent");
  const aiDraftFeedback = document.getElementById("aiDraftFeedback");
  const aiDraftFeedbackCount = document.getElementById("aiDraftFeedbackCount");
  const aiDraftRevisionNote = document.getElementById("aiDraftRevisionNote");
  const aiCancelDraftBtn = document.getElementById("aiCancelDraftBtn");
  const aiReviseDraftBtn = document.getElementById("aiReviseDraftBtn");
  const aiAcceptDraftBtn = document.getElementById("aiAcceptDraftBtn");

  // AI accepted draft handoff view
  const aiAcceptedView = document.getElementById("aiAcceptedView");
  const aiAcceptedFooter = document.getElementById("aiAcceptedFooter");
  const aiAcceptedConflictNote = document.getElementById(
    "aiAcceptedConflictNote",
  );
  const aiAcceptedSyncedNote = document.getElementById("aiAcceptedSyncedNote");
  const aiAcceptedTitle = document.getElementById("aiAcceptedTitle");
  const aiAcceptedContent = document.getElementById("aiAcceptedContent");
  const aiDiscardAcceptedBtn = document.getElementById("aiDiscardAcceptedBtn");
  const aiLoadAcceptedBtn = document.getElementById("aiLoadAcceptedBtn");
  const aiBackToEditorBtn = document.getElementById("aiBackToEditorBtn");

  if (
    !createModalEl ||
    !closeBtn ||
    !modeManualBtn ||
    !modeAiBtn ||
    !manualPane ||
    !manualFooter ||
    !createForm ||
    !manualTitleInput ||
    !manualContentInput ||
    !manualDraftNotice ||
    !manualDiscardDraftBtn ||
    !manualErrorAlert ||
    !manualActiveAiWarning ||
    !manualConfirmPublishBtn ||
    !manualCancelPublishWarningBtn ||
    !manualSubmitBtn ||
    !aiPane ||
    !aiAlert ||
    !aiAlertMessage ||
    !aiAlertActions ||
    !aiRefreshStatusBtn ||
    !aiDiscardInaccessibleSessionBtn ||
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
    !aiDraftReviewView ||
    !aiDraftFooter ||
    !aiDraftRevisionsBadge ||
    !aiDraftTitle ||
    !aiDraftContent ||
    !aiDraftFeedback ||
    !aiDraftFeedbackCount ||
    !aiDraftRevisionNote ||
    !aiCancelDraftBtn ||
    !aiReviseDraftBtn ||
    !aiAcceptDraftBtn ||
    !aiAcceptedView ||
    !aiAcceptedFooter ||
    !aiAcceptedConflictNote ||
    !aiAcceptedSyncedNote ||
    !aiAcceptedTitle ||
    !aiAcceptedContent ||
    !aiDiscardAcceptedBtn ||
    !aiLoadAcceptedBtn ||
    !aiBackToEditorBtn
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
    draftRemainingRevisions: 0,
    acceptedEditorThreadId: null,
    sessionInaccessible: false,
  };

  const hasUnsavedManualContent = () =>
    Boolean(
      manualTitleInput.value.trim() || manualContentInput.value.trim(),
    );

  const isEditingAcceptedDraft = () =>
    Boolean(aiState.threadId) &&
    aiState.stage === "accepted" &&
    aiState.acceptedEditorThreadId === aiState.threadId;

  const hasUnrelatedActiveAiSession = () =>
    Boolean(aiState.threadId) && !isEditingAcceptedDraft();

  const showManualError = (message) => {
    manualErrorAlert.textContent = message;
    manualErrorAlert.classList.remove("d-none");
  };

  const clearManualError = () => {
    manualErrorAlert.textContent = "";
    manualErrorAlert.classList.add("d-none");
  };

  const hideUnrelatedPublishWarning = () => {
    manualActiveAiWarning.classList.add("d-none");
  };

  const showAiAlert = (variant, message, { showRefresh = false } = {}) => {
    aiAlert.className = `alert alert-${variant}`;
    aiAlertMessage.textContent = message;
    aiAlertActions.classList.toggle(
      "d-none",
      !aiState.threadId || !(showRefresh || aiState.sessionInaccessible),
    );
    aiDiscardInaccessibleSessionBtn.classList.toggle(
      "d-none",
      !aiState.sessionInaccessible,
    );
  };

  const clearAiAlert = () => {
    aiAlert.className = "alert alert-danger d-none";
    aiAlertMessage.textContent = "";
    aiAlertActions.classList.add("d-none");
    aiDiscardInaccessibleSessionBtn.classList.add("d-none");
  };

  const updateResearchFeedbackCounter = () => {
    aiResearchFeedbackCount.textContent = `${aiResearchFeedback.value.length} / 1000`;
  };

  const updateDraftFeedbackCounter = () => {
    aiDraftFeedbackCount.textContent = `${aiDraftFeedback.value.length} / 1000`;
  };

  const updateStepper = (activeStep) => {
    const order = ["configure", "research", "draft"];
    const activeIndex =
      activeStep === "complete" ? order.length : order.indexOf(activeStep);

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
    aiDraftFooter.classList.add("d-none");
    aiAcceptedFooter.classList.add("d-none");

    if (aiState.mode === "manual") {
      manualFooter.classList.remove("d-none");
      return;
    }

    if (aiState.view === "configure") {
      aiConfigFooter.classList.remove("d-none");
    } else if (aiState.view === "research_review") {
      aiResearchFooter.classList.remove("d-none");
    } else if (aiState.view === "draft_review") {
      aiDraftFooter.classList.remove("d-none");
    } else if (aiState.view === "accepted") {
      aiAcceptedFooter.classList.remove("d-none");
    }
  };

  const setAiView = (view) => {
    aiState.view = view;
    aiConfigView.classList.toggle("d-none", view !== "configure");
    aiResearchReviewView.classList.toggle(
      "d-none",
      view !== "research_review",
    );
    aiDraftReviewView.classList.toggle("d-none", view !== "draft_review");
    aiAcceptedView.classList.toggle("d-none", view !== "accepted");

    if (view === "configure") {
      updateStepper("configure");
    } else if (view === "research_review") {
      updateStepper("research");
    } else if (view === "draft_review") {
      updateStepper("draft");
    } else if (view === "accepted") {
      updateStepper("complete");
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

    if (!isManual) {
      hideUnrelatedPublishWarning();
    }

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
    manualDiscardDraftBtn.disabled = isInFlight;
    manualConfirmPublishBtn.disabled = isInFlight;
    manualCancelPublishWarningBtn.disabled = isInFlight;

    if (aiConfigCancelBtn) aiConfigCancelBtn.disabled = isInFlight;
    aiStartGenerationBtn.disabled = isInFlight || Boolean(aiState.threadId);
    for (const presetBtn of aiTonePresets) {
      presetBtn.disabled = isInFlight;
    }

    const reviewActionsDisabled = isInFlight || aiState.sessionInaccessible;
    aiCancelResearchBtn.disabled = reviewActionsDisabled;
    aiApproveResearchBtn.disabled = reviewActionsDisabled;
    aiReviseResearchBtn.disabled =
      reviewActionsDisabled || aiState.remainingRevisions <= 0;

    aiCancelDraftBtn.disabled = reviewActionsDisabled;
    aiAcceptDraftBtn.disabled = reviewActionsDisabled;
    aiReviseDraftBtn.disabled =
      reviewActionsDisabled || aiState.draftRemainingRevisions <= 0;

    aiDiscardAcceptedBtn.disabled = isInFlight;
    aiLoadAcceptedBtn.disabled = isInFlight;
    aiBackToEditorBtn.disabled = isInFlight;

    aiRefreshStatusBtn.disabled = isInFlight;
    aiDiscardInaccessibleSessionBtn.disabled = isInFlight;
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
    aiState.draftRemainingRevisions = 0;
    aiState.acceptedEditorThreadId = null;
    aiState.sessionInaccessible = false;

    aiResearchContent.textContent = "";
    aiResearchSources.replaceChildren();
    aiResearchFeedback.value = "";
    updateResearchFeedbackCounter();
    aiResearchRevisionNote.textContent = "";
    aiResearchRevisionsBadge.textContent = "";

    aiDraftTitle.textContent = "";
    aiDraftContent.textContent = "";
    aiDraftFeedback.value = "";
    updateDraftFeedbackCounter();
    aiDraftRevisionNote.textContent = "";
    aiDraftRevisionsBadge.textContent = "";

    aiAcceptedTitle.textContent = "";
    aiAcceptedContent.textContent = "";
    aiAcceptedConflictNote.classList.add("d-none");
    aiAcceptedSyncedNote.classList.add("d-none");
    aiLoadAcceptedBtn.classList.add("d-none");
    aiBackToEditorBtn.classList.add("d-none");

    manualDraftNotice.classList.add("d-none");
    hideUnrelatedPublishWarning();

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
    aiState.acceptedEditorThreadId = null;
    manualDraftNotice.classList.add("d-none");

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
      updateResearchFeedbackCounter();
    }

    setAiView("research_review");
    syncActionStates();
  };

  const renderDraftReview = (data, { preserveFeedback = false } = {}) => {
    aiState.threadId = data.thread_id;
    aiState.stage = data.stage;
    aiState.interruptId = data.interrupt_id;
    aiState.draftTitle = data.draft_title || "";
    aiState.draftContent = data.draft_content || "";
    aiState.draftRemainingRevisions =
      typeof data.remaining_revisions === "number"
        ? Math.max(0, data.remaining_revisions)
        : 0;
    aiState.acceptedEditorThreadId = null;
    manualDraftNotice.classList.add("d-none");

    aiDraftTitle.textContent = aiState.draftTitle;
    aiDraftContent.textContent = aiState.draftContent;
    aiDraftRevisionsBadge.textContent = `Revisions left: ${aiState.draftRemainingRevisions}`;
    aiDraftRevisionNote.textContent =
      aiState.draftRemainingRevisions > 0
        ? `Feedback is used when clicking Revise Draft (${aiState.draftRemainingRevisions} revision${aiState.draftRemainingRevisions === 1 ? "" : "s"} remaining).`
        : "No draft revisions remaining. Accept to edit manually or cancel.";

    if (!preserveFeedback) {
      aiDraftFeedback.value = "";
      updateDraftFeedbackCounter();
    }

    setAiView("draft_review");
    syncActionStates();
  };

  const renderAcceptedView = () => {
    aiAcceptedTitle.textContent = aiState.draftTitle;
    aiAcceptedContent.textContent = aiState.draftContent;

    const applied = isEditingAcceptedDraft();
    aiAcceptedConflictNote.classList.toggle("d-none", applied);
    aiAcceptedSyncedNote.classList.toggle("d-none", !applied);
    aiLoadAcceptedBtn.classList.toggle("d-none", applied);
    aiBackToEditorBtn.classList.toggle("d-none", !applied);

    setAiView("accepted");
    syncActionStates();
  };

  const applyAcceptedDraftToEditor = () => {
    manualTitleInput.value = aiState.draftTitle;
    manualContentInput.value = aiState.draftContent;
    aiState.acceptedEditorThreadId = aiState.threadId;
    manualDraftNotice.classList.remove("d-none");
    hideUnrelatedPublishWarning();
    clearManualError();

    renderAcceptedView();
    setMode("manual", { force: true });
  };

  const handleAcceptedResponse = (data) => {
    const alreadyApplied =
      isEditingAcceptedDraft() && aiState.threadId === data.thread_id;

    aiState.threadId = data.thread_id;
    aiState.stage = "accepted";
    aiState.interruptId = null;
    aiState.draftTitle = data.draft_title || "";
    aiState.draftContent = data.draft_content || "";
    aiState.draftRemainingRevisions = 0;

    if (alreadyApplied) {
      renderAcceptedView();
      return;
    }

    aiState.acceptedEditorThreadId = null;

    if (!hasUnsavedManualContent()) {
      applyAcceptedDraftToEditor();
      return;
    }

    renderAcceptedView();
  };

  const discardAcceptedDraft = () => {
    if (isInFlight) {
      return;
    }

    const wasApplied = isEditingAcceptedDraft();
    clearAiSession();
    clearAiAlert();

    if (wasApplied) {
      createForm.reset();
      clearManualError();
    }
  };

  const applyAiResponse = (data, { preserveFeedback = false } = {}) => {
    if (
      !data?.thread_id ||
      (aiState.threadId && data.thread_id !== aiState.threadId)
    ) {
      showAiAlert(
        "danger",
        "Received an unexpected response from the AI service.",
        { showRefresh: Boolean(aiState.threadId) },
      );
      return false;
    }

    if (data.stage === "research_review" || data.stage === "draft_review") {
      if (typeof data.interrupt_id !== "string" || !data.interrupt_id) {
        showAiAlert("danger", "The server did not return a review interrupt.", {
          showRefresh: Boolean(aiState.threadId),
        });
        return false;
      }
      aiState.sessionInaccessible = false;
      if (data.stage === "research_review") {
        renderResearchReview(data, { preserveFeedback });
      } else {
        renderDraftReview(data, { preserveFeedback });
      }
      return true;
    }

    if (data.stage === "accepted") {
      aiState.sessionInaccessible = false;
      handleAcceptedResponse(data);
      return true;
    }

    if (data.stage === "cancelled") {
      clearAiSession();
      clearAiAlert();
      setMode("manual", { force: true });
      return true;
    }

    showAiAlert(
      "danger",
      "Received an unsupported workflow stage from the server.",
      { showRefresh: Boolean(aiState.threadId) },
    );
    return false;
  };

  const showInaccessibleGeneration = () => {
    aiState.sessionInaccessible = true;
    showAiAlert(
      "warning",
      "This AI generation could not be found or is no longer accessible. Refresh Status to check again, or discard the local AI session to start over.",
    );
    syncActionStates();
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
        const stage = data?.stage;
        const sameStage = stage === previousStage;
        const stateUnchanged =
          sameStage && (data?.interrupt_id || null) === previousInterruptId;
        const preserveFeedback =
          sameStage && (stage === "research_review" || stage === "draft_review");

        if (!applyAiResponse(data, { preserveFeedback })) {
          return false;
        }

        if (stage === "cancelled" || stage === "accepted") {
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
        showInaccessibleGeneration();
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
          "warning",
          "The AI service is temporarily unavailable. Your session is preserved. Use Refresh Status to check again.",
          { showRefresh: true },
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

    if (response.status === 404 && hadActiveThread && aiState.threadId) {
      showInaccessibleGeneration();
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

  const publishManualPost = async ({ discardThreadId = null } = {}) => {
    const associatedThreadId = isEditingAcceptedDraft() ? aiState.threadId : null;
    const unrelatedThreadId = associatedThreadId ? null : aiState.threadId;
    if (isInFlight || (unrelatedThreadId && discardThreadId !== unrelatedThreadId)) {
      return;
    }

    clearManualError();
    hideUnrelatedPublishWarning();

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

        if (associatedThreadId || unrelatedThreadId) {
          clearAiSession();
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
            ? "Publishing failed due to a server error. The post may have been created — check before retrying. Your content is preserved."
            : getErrorMessage(errorPayload),
        );
      }
    } catch {
      showManualError(
        "Network error while publishing. The server may have created the post even though confirmation was not received. Your content is preserved.",
      );
    } finally {
      if (!redirecting && isInFlight) {
        setInFlight(false);
      }
    }
  };

  // Shared resume decision handler for research_review and draft_review
  const stageDecisionConfig = {
    research_review: {
      feedbackInput: aiResearchFeedback,
      getRemaining: () => aiState.remainingRevisions,
      emptyFeedbackMsg:
        "Please enter feedback describing what should be revised in the research.",
      noRevisionsMsg:
        "No research revisions remaining. Approve to write the draft or cancel.",
      loadingMessages: {
        approve: "Writing your blog draft...",
        revise: "Revising research with your feedback...",
        cancel: "Cancelling AI generation...",
      },
    },
    draft_review: {
      feedbackInput: aiDraftFeedback,
      getRemaining: () => aiState.draftRemainingRevisions,
      emptyFeedbackMsg:
        "Please enter editing feedback describing what should be revised in the draft.",
      noRevisionsMsg:
        "No draft revisions remaining. Accept the draft to edit it manually or cancel.",
      loadingMessages: {
        accept: "Finalizing draft...",
        revise: "Revising draft with your feedback...",
        cancel: "Cancelling AI generation...",
      },
    },
  };

  const submitWorkflowDecision = async ({ stage, decision }) => {
    const config = stageDecisionConfig[stage];
    if (
      !config ||
      isInFlight ||
      aiState.sessionInaccessible ||
      !aiState.threadId ||
      !aiState.interruptId ||
      aiState.stage !== stage
    ) {
      return;
    }

    clearAiAlert();

    const feedback = config.feedbackInput.value.trim();

    if (decision === "revise") {
      if (config.getRemaining() <= 0) {
        showAiAlert("warning", config.noRevisionsMsg);
        return;
      }
      if (!feedback) {
        showAiAlert("danger", config.emptyFeedbackMsg);
        config.feedbackInput.focus();
        return;
      }
      if (feedback.length > 1000) {
        showAiAlert("danger", "Feedback must be 1000 characters or fewer.");
        config.feedbackInput.focus();
        return;
      }
    }

    let redirecting = false;
    let needsStateSync = false;
    setInFlight(
      true,
      config.loadingMessages[decision] || "Processing decision...",
    );

    try {
      const response = await authFetch(
        `/api/ai/generations/${aiState.threadId}/resume`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            stage,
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

  // Prevent accidental dismissal while a request is in flight
  createModalEl.addEventListener("hide.bs.modal", (event) => {
    if (isInFlight && !allowProgrammaticHide) {
      event.preventDefault();
    }
  });

  createModalEl.addEventListener("show.bs.modal", () => {
    clearManualError();
    hideUnrelatedPublishWarning();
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

  aiResearchFeedback.addEventListener("input", updateResearchFeedbackCounter);
  aiDraftFeedback.addEventListener("input", updateDraftFeedbackCounter);

  aiRefreshStatusBtn.addEventListener("click", async () => {
    if (isInFlight || !aiState.threadId) return;
    await syncLatestGenerationState({
      loadingMessage: "Checking generation status...",
    });
  });

  aiDiscardInaccessibleSessionBtn.addEventListener("click", () => {
    if (isInFlight || !aiState.sessionInaccessible) return;
    if (!window.confirm("Discard this local AI session, including its draft and feedback?")) {
      return;
    }
    clearAiSession();
    clearAiAlert();
  });

  // Manual Post Submission
  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isInFlight) {
      return;
    }

    clearManualError();

    if (hasUnrelatedActiveAiSession()) {
      manualActiveAiWarning.classList.remove("d-none");
      manualCancelPublishWarningBtn.focus();
      return;
    }

    await publishManualPost();
  });

  manualConfirmPublishBtn.addEventListener("click", async () => {
    if (
      isInFlight ||
      !hasUnrelatedActiveAiSession() ||
      manualActiveAiWarning.classList.contains("d-none")
    ) {
      return;
    }
    if (!createForm.reportValidity()) {
      hideUnrelatedPublishWarning();
      return;
    }
    await publishManualPost({ discardThreadId: aiState.threadId });
  });

  manualCancelPublishWarningBtn.addEventListener("click", () => {
    hideUnrelatedPublishWarning();
  });

  manualDiscardDraftBtn.addEventListener("click", discardAcceptedDraft);

  // AI Step 1: Start Generation (POST /api/ai/generations)
  aiConfigForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isInFlight || aiState.threadId) {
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

  // AI Step 2: Research Review Decisions
  aiApproveResearchBtn.addEventListener("click", () => {
    submitWorkflowDecision({ stage: "research_review", decision: "approve" });
  });

  aiReviseResearchBtn.addEventListener("click", () => {
    submitWorkflowDecision({ stage: "research_review", decision: "revise" });
  });

  aiCancelResearchBtn.addEventListener("click", () => {
    submitWorkflowDecision({ stage: "research_review", decision: "cancel" });
  });

  // AI Step 3: Draft Review Decisions
  aiAcceptDraftBtn.addEventListener("click", () => {
    submitWorkflowDecision({ stage: "draft_review", decision: "accept" });
  });

  aiReviseDraftBtn.addEventListener("click", () => {
    submitWorkflowDecision({ stage: "draft_review", decision: "revise" });
  });

  aiCancelDraftBtn.addEventListener("click", () => {
    submitWorkflowDecision({ stage: "draft_review", decision: "cancel" });
  });

  // AI Step 3b: Accepted Draft Handoff Actions
  aiLoadAcceptedBtn.addEventListener("click", () => {
    if (isInFlight || aiState.stage !== "accepted") return;
    applyAcceptedDraftToEditor();
  });

  aiBackToEditorBtn.addEventListener("click", () => {
    if (isInFlight) return;
    setMode("manual");
  });

  aiDiscardAcceptedBtn.addEventListener("click", discardAcceptedDraft);

  // Initialize default view state
  updateResearchFeedbackCounter();
  updateDraftFeedbackCounter();
  setAiView("configure");
  setMode("manual");
}

initPostComposer();
