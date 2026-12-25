"use client";

import { useState, useEffect, useContext } from "react";
import type { ReactNode, SubmitEvent } from "react";
import { ArrowRightIcon, CheckIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { Toast } from "@base-ui/react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import { PageLoading } from "@/app/page-reveal";
import FieldInput from "./field-input";
import LogInButton from "./log-in-button";
import SwitchButton from "../switches/switch-text";
import NumberInput, { PASSCODE_LENGTH } from "./number-input";
import { Button } from "../../ui/button";
import { Card } from "../../ui/card";
import { Field, FieldGroup, FieldLabel, FieldError } from "../../ui/field";
import { Tape } from "../../ui/tape";
import { scrapbooksApi, type ScrapbookLookup } from "@/lib/api/scrapbooks";
import { Spinner } from "@/components/ui/spinner";

const validNamePattern = /^[a-z0-9-]+$/;

type ScrapbookAccessProps = {
  children: ReactNode;
  missingSlug?: string;
  initialAccess?: ScrapbookLookup;
  initialEditMode?: boolean;
};

export default function ScrapbookAccess({
  children,
  missingSlug,
  initialAccess,
  initialEditMode = false,
}: ScrapbookAccessProps) {
  const [name, setName] = useState(initialAccess?.slug ?? missingSlug ?? "");
  const [passcode, setPasscode] = useState("");
  const [isPasscodeInvalid, setIsPasscodeInvalid] = useState(false);
  const [isNameInvalid, setIsNameInvalid] = useState(
    Boolean(missingSlug && !validNamePattern.test(missingSlug)),
  );
  const [access, setAccess] = useState(initialAccess);
  const [isEditMode, setIsEditMode] = useState(initialEditMode);
  const [isExisting, setIsExisting] = useState(Boolean(initialAccess));

  const router = useRouter();
  const pageLoading = useContext(PageLoading);
  const toastManager = Toast.useToastManager();

  useEffect(() => {
    if (pageLoading || !missingSlug) return;

    const url = new URL(window.location.href);
    if (!url.searchParams.has("missing")) return;

    toastManager.add({
      title:
        "Oops the scrapbook you want to access doesn't exist... Create it now!",
      type: "warning",
    });

    url.searchParams.delete("missing");
    // replaceState() cleans up the URL while preserving the form's local state
    window.history.replaceState(null, "", url);
  }, [missingSlug, pageLoading, toastManager]);

  const createScrapbook = useMutation({
    mutationFn: scrapbooksApi.create,
    gcTime: 0,
    onSuccess: (scrapbook) => {
      router.push(`/${scrapbook.slug}/edit`);
    },
  });

  function enterScrapbook(slug: string, editMode: boolean) {
    const path = editMode ? `/${slug}/edit` : `/${slug}`;
    if (window.location.pathname === path) {
      router.refresh();
      return;
    }
    router.push(path);
  }

  const unlockScrapbook = useMutation({
    mutationFn: scrapbooksApi.unlock,
    gcTime: 0,
    onSuccess: ({ slug }) => {
      resetPasscode();
      enterScrapbook(slug, isEditMode);
    },
    onError: (error) => {
      if (error.message === "NOT_FOUND") {
        router.replace(`/?missing=${encodeURIComponent(name)}`);
      }
    },
  });

  function unlock() {
    unlockScrapbook.mutate({
      slug: name,
      role: isEditMode ? "editor" : "viewer",
      passcode,
    });
  }

  const lookupScrapbook = useMutation({
    mutationFn: (slug: string) => scrapbooksApi.lookup(slug),
    onSuccess: (scrapbook, slug) => {
      if (!scrapbook) {
        router.replace(`/?missing=${encodeURIComponent(slug)}`);
        return;
      }

      setAccess(scrapbook);
    },
  });

  const isPending =
    createScrapbook.isPending ||
    lookupScrapbook.isPending ||
    unlockScrapbook.isPending;

  const needsPin = isEditMode ? !access?.can_edit : !access?.can_view;
  const showPasscode = !isExisting || (Boolean(access) && needsPin);
  const pinLabel =
    !isExisting || isEditMode ? "Editor PIN" : "Private scrapbook PIN";

  function getSubmitLabel() {
    if (!isExisting) return "Create scrapbook";
    if (!access) return "Continue";
    return isEditMode ? "Edit scrapbook" : "View scrapbook";
  }

  function getPasscodeError() {
    if (isPasscodeInvalid) return "Please enter four digits!";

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
    setPasscode("");
    setIsPasscodeInvalid(false);
  }

  function resetAccess() {
    setAccess(undefined);
    setIsEditMode(false);
    createScrapbook.reset();
    lookupScrapbook.reset();
    unlockScrapbook.reset();
  }

  function resetForm() {
    resetPasscode();
    resetAccess();
    setName("");
    setIsNameInvalid(false);
  }

  function handleNameChange(value: string) {
    resetAccess();

    if (isExisting) {
      resetPasscode();
    }

    setIsNameInvalid(!validNamePattern.test(value));
    setName(value);
  }

  function handlePasscodeChange(value: string) {
    createScrapbook.reset();
    unlockScrapbook.reset();
    setPasscode(value);
    setIsPasscodeInvalid(false);
  }

  function handleEditModeChange(checked: boolean) {
    unlockScrapbook.reset();
    resetPasscode();
    setIsEditMode(checked);
  }

  function handleModeChange() {
    if (isPending) return;

    resetForm();
    setIsExisting((prev) => !prev);
    document.getElementById("scrapbook-name")?.focus();
  }

  function validateForm() {
    if (!name || isNameInvalid) {
      setIsNameInvalid(true);
      document.getElementById("scrapbook-name")?.focus();
      return false;
    }

    if (showPasscode && passcode.length !== PASSCODE_LENGTH) {
      setIsPasscodeInvalid(true);
      document.getElementById("passcode")?.focus();
      return false;
    }

    return true;
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending || !validateForm()) return;

    if (!isExisting) {
      createScrapbook.mutate({
        slug: name,
        editor_pin: passcode,
      });
      return;
    }

    if (!access) {
      lookupScrapbook.mutate(name);
      return;
    }

    if (showPasscode) {
      unlock();
      return;
    }

    enterScrapbook(name, isEditMode);
  }

  const scrapbookFields = (
    <FieldGroup
      id="scrapbook-fields"
      className={isExisting ? undefined : "gap-6"}
    >
      <FieldInput
        isInvalid={
          isNameInvalid || createScrapbook.isError || lookupScrapbook.isError
        }
        id="scrapbook-name"
        value={name}
        onChange={handleNameChange}
        label={
          isExisting
            ? "Enter your scrapbook name."
            : "Create a name for your scrapbook."
        }
        placeholder="for-u-and-i"
        description={
          isExisting
            ? undefined
            : "No spaces, just dashes. And only numbers and letters please."
        }
        errorMessage={
          createScrapbook.error?.message ??
          lookupScrapbook.error?.message ??
          "No spaces, just dashes. And only numbers and letters please."
        }
      />
      {access?.can_edit && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <CheckIcon aria-hidden size={18} weight="bold" />
          You already have editing access.
        </p>
      )}
      {access && !access.can_edit && (
        <Field>
          <SwitchButton
            accessibleLabel="Edit mode"
            checked={isEditMode}
            labels={["Edit mode", "Edit mode"]}
            onChange={handleEditModeChange}
          />
        </Field>
      )}
      {showPasscode && (
        <Field>
          <FieldLabel htmlFor="passcode">{pinLabel}</FieldLabel>
          <NumberInput
            key={pinLabel}
            id="passcode"
            value={passcode}
            onChange={handlePasscodeChange}
            aria-invalid={Boolean(getPasscodeError())}
            aria-describedby={getPasscodeError() ? "passcode-error" : undefined}
          />
          {!isExisting && (
            <p className="text-sm text-muted-foreground">
              Something you can remember! You’ll need it to edit your scrapbook
              on return.
            </p>
          )}
          {getPasscodeError() && (
            <FieldError id="passcode-error" role="alert">
              {getPasscodeError()}
            </FieldError>
          )}
        </Field>
      )}
      <Field>
        <Button
          type="submit"
          variant="link"
          className="w-full no-underline hover:underline text-foreground justify-start p-0"
        >
          {getSubmitLabel()}
          {isPending ? <Spinner /> : <ArrowRightIcon />}
        </Button>
        {access?.can_edit && (
          <Button
            type="button"
            variant="link"
            className="w-full no-underline hover:underline text-foreground justify-start p-0"
            onClick={() => enterScrapbook(access.slug, true)}
          >
            Edit scrapbook
            <ArrowRightIcon />
          </Button>
        )}
      </Field>
    </FieldGroup>
  );

  return (
    <>
      <div className="relative flex max-w-full flex-col items-start">
        {children}
        <div className="relative isolate mt-8 grid max-w-full grid-cols-[minmax(0,3rem)_auto_minmax(0,3rem)]">
          <Card
            className="col-start-2 border-0 bg-[url('/woods.png')] bg-cover bg-center p-6 sm:w-md"
            contentClassName="relative"
          >
            <Image
              data-page-image
              className="absolute -top-8 -left-14 z-10"
              src="/star.png"
              alt=""
              width={64}
              height={64}
            />
            <Image
              data-page-image
              className="absolute top-2 -left-10 z-10"
              src="/star.png"
              alt=""
              width={64}
              height={64}
            />
            <form noValidate onSubmit={handleSubmit}>
              <fieldset disabled={isPending}>{scrapbookFields}</fieldset>
            </form>
          </Card>
        </div>
      </div>
      <Card
        className="relative mt-10 mb-6 mr-10 self-end border-0 lg:absolute lg:right-10 lg:bottom-10 lg:m-0"
        contentClassName="p-4"
      >
        <Tape />
        <LogInButton isExisting={isExisting} onClick={handleModeChange} />
      </Card>
    </>
  );
}
