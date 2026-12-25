"use client";

import { useCallback, useState, useEffect } from "react";
import type { ReactNode, SubmitEvent } from "react";
import { ArrowRightIcon, LockIcon, LockOpenIcon } from "@phosphor-icons/react";
import Image from "next/image";
import { Toast } from "@base-ui/react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";

import FieldInput from "./field-input";
import NumberInput from "./number-input";
import LogInButton from "./log-in-button";
import SwitchButton from "../switches/switch-text";
import { Button } from "../../ui/button";
import { Card } from "../../ui/card";
import { Field, FieldGroup, FieldLabel, FieldError } from "../../ui/field";
import { Tape } from "../../ui/tape";
import { scrapbooksApi } from "@/lib/api/scrapbooks";

const validNamePattern = /^[a-z0-9-]+$/;
const privacyLabels = [
  <LockOpenIcon size={18} key="unlocked" />,
  <LockIcon size={18} key="locked" />,
];

type ScrapbookAccessProps = {
  children: ReactNode;
  missingSlug?: string;
};

export default function ScrapbookAccess({
  children,
  missingSlug,
}: ScrapbookAccessProps) {
  const [name, setName] = useState(missingSlug ?? "");
  const [passcode, setPasscode] = useState("");
  const [isPasscodeInvalid, setIsPasscodeInvalid] = useState(false);
  const [isNameInvalid, setIsNameInvalid] = useState(
    Boolean(missingSlug && !validNamePattern.test(missingSlug)),
  );
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [isExisting, setIsExisting] = useState(false);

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
    onSuccess: (scrapbook) => {
      router.push(`/${scrapbook.slug}`);
    },
  });

  const { reset, isPending } = createScrapbook;

  const handleNameChange = useCallback(
    (value: string) => {
      reset();
      setIsNameInvalid(!validNamePattern.test(value));
      setName(value);
    },
    [reset],
  );

  const handlePasscodeChange = useCallback((value: string) => {
    setPasscode(value);
    setIsPasscodeInvalid(false);
  }, []);

  const handlePrivacyChange = useCallback(() => {
    setIsPrivate((prev) => !prev);
  }, []);

  const handleModeChange = useCallback(() => {
    if (isPending) return;
    reset();
    setIsExisting((current) => !current);
    setIsPrivate(false);
    setPasscode("");
    setName("");
    setIsNameInvalid(false);
    document.getElementById("scrapbook-name")?.focus();
  }, [reset, isPending]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isPending) return;

    if (isNameInvalid || !name) {
      alert("Please fill out a valid name");
      return;
    }

    if (isExisting) {
      router.push(`/${name}`);
      return;
    }

    if (isPrivate) {
      alert("Private scrapbooks are not available yet.");
      return;
    }

    createScrapbook.mutate(name);
  }

  const scrapbookFields = (
    <FieldGroup
      id="scrapbook-fields"
      className={isExisting ? undefined : "gap-6"}
    >
      <FieldInput
        isInvalid={isNameInvalid || createScrapbook.isError}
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
          "No spaces, just dashes. And only numbers and letters please."
        }
      />
      {!isExisting && (
        <>
          <Field>
            <SwitchButton
              accessibleLabel="Private scrapbook"
              checked={isPrivate}
              labels={privacyLabels}
              onChange={handlePrivacyChange}
            />
          </Field>
          {isPrivate && (
            <Field>
              <FieldLabel htmlFor="passcode">Create a 4-digit PIN.</FieldLabel>
              <NumberInput
                id="passcode"
                value={passcode}
                onChange={handlePasscodeChange}
                aria-invalid={isPasscodeInvalid || undefined}
                aria-describedby={
                  isPasscodeInvalid
                    ? "passcode-help passcode-error"
                    : "passcode-help"
                }
              />
              {isPasscodeInvalid && (
                <FieldError id="passcode-error" role="alert">
                  Enter all four digits.
                </FieldError>
              )}
            </Field>
          )}
        </>
      )}
      <Field>
        <Button
          type="submit"
          variant="link"
          className="w-full no-underline hover:underline text-foreground justify-start p-0"
        >
          {isPending ? "Creating scrapbook..." : "Enter your scrapbook"}
          <ArrowRightIcon />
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
