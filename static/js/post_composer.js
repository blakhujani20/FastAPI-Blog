import { authFetch } from "/static/js/auth.js";
import { getErrorMessage, hideModal, showModal } from "/static/js/utils.js";

let isInitialized = false;

export function initPostComposer() {
  if (isInitialized) {
    return;
  }

  const createModalEl = document.getElementById("createPostModal");
  const createForm = document.getElementById("createPostForm");
  const errorAlert = document.getElementById("createPostError");
  const submitBtn = document.getElementById("createPostSubmitBtn");

  if (!createModalEl || !createForm || !errorAlert || !submitBtn) {
    return;
  }

  isInitialized = true;
  let isSubmitting = false;

  const showInlineError = (message) => {
    errorAlert.textContent = message;
    errorAlert.classList.remove("d-none");
  };

  const clearInlineError = () => {
    errorAlert.textContent = "";
    errorAlert.classList.add("d-none");
  };

  const setSubmittingState = (submitting) => {
    isSubmitting = submitting;
    submitBtn.disabled = submitting;
    submitBtn.textContent = submitting ? "Posting..." : "Post";
  };

  createModalEl.addEventListener("show.bs.modal", () => {
    clearInlineError();
  });

  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    clearInlineError();

    const formData = new FormData(createForm);
    const postData = Object.fromEntries(formData.entries());

    let redirecting = false;
    setSubmittingState(true);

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
        clearInlineError();

        if (successModalEl) {
          successModalEl.addEventListener(
            "hidden.bs.modal",
            () => {
              window.location.reload();
            },
            { once: true },
          );
        }

        if (
          createModalEl.classList.contains("show") &&
          bootstrap.Modal.getInstance(createModalEl)
        ) {
          createModalEl.addEventListener(
            "hidden.bs.modal",
            () => {
              showModal("successModal");
            },
            { once: true },
          );
          hideModal("createPostModal");
        } else {
          showModal("successModal");
        }
      } else {
        let errorPayload = {};
        try {
          errorPayload = await response.json();
        } catch {
          errorPayload = {};
        }
        showInlineError(getErrorMessage(errorPayload));
      }
    } catch {
      showInlineError(
        "Network error. Please check your connection and try again.",
      );
    } finally {
      if (!redirecting) {
        setSubmittingState(false);
      }
    }
  });
}

initPostComposer();
