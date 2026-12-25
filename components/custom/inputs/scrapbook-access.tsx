"use client";

import { useState, useEffect } from "react";
import type { ReactNode, SubmitEvent } from "react";
import { ArrowRightIcon, LockIcon, LockOpenIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { Toast } from "@base-ui/react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import FieldInput from "./field-input";
import LogInButton from "./log-in-button";
import SwitchButton from "../switches/switch-text";
import NumberInput, { PASSCODE_LENGTH } from "./number-input";
import { Button } from "../../ui/button";
import { Card } from "../../ui/card";
import { Field, FieldGroup, FieldLabel, FieldError } from "../../ui/field";
import { Tape } from "../../ui/tape";
import { scrapbooksApi } from "@/lib/api/scrapbooks";
import { Spinner } from "@/components/ui/spinner";

const validNamePattern = /^[a-z0-9-]+$/;
const privacyLabels = [
  <LockOpenIcon size={18} key="unlocked" />,
  <LockIcon size={18} key="locked" />,
];

type ScrapbookAccessProps = {
  children: ReactNode;
  missingSlug?: string;
  lockedSlug?: string;
};

export default function ScrapbookAccess({
  children,
  missingSlug,
  lockedSlug,
}: ScrapbookAccessProps) {
  const [name, setName] = useState(lockedSlug ?? missingSlug ?? "");
  const [passcode, setPasscode] = useState("");
  const [isPasscodeInvalid, setIsPasscodeInvalid] = useState(false);
  const [isNameInvalid, setIsNameInvalid] = useState(
    Boolean(missingSlug && !validNamePattern.test(missingSlug)),
  );
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [isExisting, setIsExisting] = useState(Boolean(lockedSlug));

  const router = useRouter();
  const toastManager = Toast.useToastManager();

  useEffect(() => {
    if (!missingSlug) return;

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
  }, [missingSlug, toastManager]);

  const createScrapbook = useMutation({
    mutationFn: scrapbooksApi.create,
    gcTime: 0,
    onSuccess: (scrapbook) => {
      router.push(`/${scrapbook.slug}`);
    },
  });

  const lookupScrapbook = useMutation({
    mutationFn: (slug: string) => scrapbooksApi.lookup(slug),
    onSuccess: (scrapbook, slug) => {
      if (!scrapbook) {
        router.replace(`/?missing=${encodeURIComponent(slug)}`);
        return;
      }

      if (scrapbook.is_unlocked) {
        router.push(`/${scrapbook.slug}`);
      }
    },
  });

  const unlockScrapbook = useMutation({
    mutationFn: scrapbooksApi.unlock,
    gcTime: 0,
    onSuccess: (scrapbook) => {
      resetPasscode();

      if (scrapbook.slug === lockedSlug) {
        router.refresh();
        return;
      }

      router.push(`/${scrapbook.slug}`);
    },
  });

  const isPending =
    createScrapbook.isPending ||
    lookupScrapbook.isPending ||
    unlockScrapbook.isPending;

  const requiresPasscode =
    isExisting &&
    (name === lockedSlug || lookupScrapbook.data?.is_unlocked === false);

  const showPasscode = isExisting ? requiresPasscode : isPrivate;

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

  function resetMutations() {
    createScrapbook.reset();
    lookupScrapbook.reset();
    unlockScrapbook.reset();
  }

  function resetForm() {
    resetPasscode();
    resetMutations();
    setName("");
    setIsNameInvalid(false);
    setIsPrivate(false);
  }

  function handleNameChange(value: string) {
    resetMutations();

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

  function handlePrivacyChange() {
    createScrapbook.reset();
    resetPasscode();
    setIsPrivate((prev) => !prev);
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
        passcode: isPrivate ? passcode : undefined,
      });
      return;
    }

    if (requiresPasscode) {
      unlockScrapbook.mutate({
        slug: name,
        passcode,
      });
      return;
    }

    lookupScrapbook.mutate(name);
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
      {!isExisting && (
        <Field>
          <SwitchButton
            accessibleLabel="Private scrapbook"
            checked={isPrivate}
            labels={privacyLabels}
            onChange={handlePrivacyChange}
          />
        </Field>
      )}
      {showPasscode && (
        <Field>
          <FieldLabel htmlFor="passcode">
            {isExisting ? "Enter your 4-digit PIN." : "Create a 4-digit PIN."}
          </FieldLabel>
          <NumberInput
            id="passcode"
            value={passcode}
            onChange={handlePasscodeChange}
            aria-invalid={Boolean(getPasscodeError())}
            aria-describedby={getPasscodeError() ? "passcode-error" : undefined}
          />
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
          Enter your scrapbook
          {isPending ? <Spinner /> : <ArrowRightIcon />}
        </Button>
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
              className="absolute -top-8 -left-14 z-10"
              src="/star.png"
              alt=""
              width={64}
              height={64}
            />
            <Image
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
