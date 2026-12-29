import { useState, useTransition, type SubmitEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { scrapbooksApi, type ScrapbookLookup } from "@/lib/api/scrapbooks";
import { PASSCODE_LENGTH } from "./number-input";

const nameLimit = 100;
const validNamePattern = /^[A-Za-z0-9-]+$/;

export type AccessOptions = {
  missingSlug?: string;
  initialAccess?: ScrapbookLookup;
  initialEditMode?: boolean;
};

export function useScrapbookAccess({
  missingSlug,
  initialAccess,
  initialEditMode = false,
}: AccessOptions) {
  const [name, setName] = useState(initialAccess?.slug ?? missingSlug ?? "");
  const [passcode, setPasscode] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [navigating, startTransition] = useTransition();
  const [isEditMode, setIsEditMode] = useState(initialEditMode);
  const [isExisting, setIsExisting] = useState(Boolean(initialAccess));

  const router = useRouter();
  const createScrapbook = useMutation({
    mutationFn: scrapbooksApi.create,
    gcTime: 0,
    onSuccess: ({ slug }) => enterScrapbook(slug, true),
  });

  function enterScrapbook(slug: string, editMode: boolean) {
    const path = editMode ? `/${slug}/edit` : `/${slug}`;
    startTransition(() => {
      if (window.location.pathname === path) router.refresh();
      else router.push(path);
    });
  }

  const unlockScrapbook = useMutation({
    mutationFn: scrapbooksApi.unlock,
    gcTime: 0,
    onSuccess: ({ slug }, { role }) => {
      resetPasscode();
      enterScrapbook(slug, role === "editor");
    },
    onError: (error, { slug }) => {
      if (error.message === "NOT_FOUND") {
        startTransition(() =>
          router.replace(`/?missing=${encodeURIComponent(slug)}`),
        );
      }
    },
  });

  const isPending =
    navigating || createScrapbook.isPending || unlockScrapbook.isPending;
  const slug = name.toLowerCase();
  const editorPin = !isExisting || isEditMode;
  const showPasscode =
    editorPin || (initialAccess?.slug === slug && !initialAccess.can_view);

  const invalidName = name.length > nameLimit || !validNamePattern.test(name);
  const invalidPin = showPasscode && passcode.length !== PASSCODE_LENGTH;

  function getPasscodeError() {
    if (submitted && !invalidName && invalidPin)
      return "Please enter four digits!";

    const error = unlockScrapbook.error?.message;

    if (!error) return undefined;

    switch (error) {
      case "RATE_LIMITED":
        return "Too many attempts. Please wait a minute!";
      case "INVALID_PIN":
        return "Incorrect PIN :( Please try again.";
      default:
        return "Something went wrong. Please try again.";
    }
  }

  function resetPasscode() {
    unlockScrapbook.reset();
    setPasscode("");
    setSubmitted(false);
  }

  function handleNameChange(value: string) {
    createScrapbook.reset();
    if (isExisting) resetPasscode();
    else setSubmitted(false);
    setName(value);
  }

  function handlePasscodeChange(value: string) {
    createScrapbook.reset();
    unlockScrapbook.reset();
    setPasscode(value);
    setSubmitted(false);
  }

  function handleEditModeChange(checked: boolean) {
    resetPasscode();
    setIsEditMode(checked);
  }

  function handleModeChange() {
    if (isPending) return;

    resetPasscode();
    createScrapbook.reset();
    setName("");
    setIsEditMode(false);
    setIsExisting((prev) => !prev);
    document.getElementById("scrapbook-name")?.focus();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    if (invalidName || invalidPin) {
      setSubmitted(true);
      document
        .getElementById(invalidName ? "scrapbook-name" : "passcode")
        ?.focus();
      return;
    }

    if (!isExisting) {
      createScrapbook.mutate({
        slug,
        editor_pin: passcode,
      });
      return;
    }

    if (showPasscode) {
      unlockScrapbook.mutate({
        slug,
        role: isEditMode ? "editor" : "viewer",
        passcode,
      });
      return;
    }

    enterScrapbook(slug, false);
  }

  return {
    handleModeChange,
    form: {
      isExisting,
      isPending,
      name: {
        value: name,
        maxLength: nameLimit,
        isInvalid:
          (invalidName && (submitted || !!name)) || createScrapbook.isError,
        errorMessage:
          name.length > nameLimit
            ? `Use at most ${nameLimit} characters.`
            : createScrapbook.error?.message,
        onChange: handleNameChange,
      },
      editMode: { checked: isEditMode, onChange: handleEditModeChange },
      pin: showPasscode
        ? {
            value: passcode,
            error: getPasscodeError(),
            onChange: handlePasscodeChange,
          }
        : null,
      onSubmit: handleSubmit,
    },
  };
}
