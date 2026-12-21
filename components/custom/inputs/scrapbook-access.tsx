'use client';

import { useCallback, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { ArrowRightIcon, LockIcon, LockOpenIcon } from "@phosphor-icons/react";
import Image from "next/image";

import FieldInput from "./field-input";
import NumberInput, { PASSCODE_LENGTH } from "./number-input";
import { Button } from "../../ui/button";
import { Card } from "../../ui/card";
import { Field, FieldGroup, FieldLabel, FieldError } from "../../ui/field";
import { Tape } from "../../ui/tape";
import LogInButton from "./log-in-button";
import SwitchButton from "../switches/switch-text";

const validNamePattern = /^[a-z0-9-]+$/;
const privacyLabels = [
  <LockOpenIcon size={18} key="unlocked" />,
  <LockIcon size={18} key="locked" />
];

export default function ScrapbookAccess({ children }: { children: ReactNode }) {
  const [name, setName] = useState<string>('');
  const [passcode, setPasscode] = useState("");
  const [isPasscodeInvalid, setIsPasscodeInvalid] = useState(false);
  const [isNameInvalid, setIsNameInvalid] = useState<boolean>(false);
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [isOpening, setIsOpening] = useState(false);
  // TODO: connect backend to save name and passcode, and handle errors

  const handleNameChange = useCallback((value: string) => {
    setIsNameInvalid(!validNamePattern.test(value));
    setName(value);
  }, []);

  const handlePasscodeChange = useCallback((value: string) => {
    setPasscode(value);
    setIsPasscodeInvalid(false);
  }, []);

  const handlePrivacyChange = useCallback(() => {
    setIsPrivate(prev => !prev)
  }, []);

  const handleModeChange = useCallback(() => {
    setIsOpening((current) => !current)
    setName('')
    setIsNameInvalid(false)
    document.getElementById("scrapbook-name")?.focus();
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isNameInvalid || name.length === 0) {
      alert('Please fill out a valid name');
      return;
    }

    if (!isOpening && isPrivate && passcode.length !== PASSCODE_LENGTH) {
      setIsPasscodeInvalid(true);
      document.getElementById("passcode")?.focus();
      return;
    }

    // TODO: send name and passcode to backend for processing
    const currentUrl = new URL(window.location.href);
    currentUrl.pathname = `/${name}`;
    window.location.href = currentUrl.toString();
  }

  const scrapbookFields = (
    <FieldGroup id="scrapbook-fields" className={isOpening ? undefined : "gap-6"}>
      <FieldInput
        isInvalid={isNameInvalid}
        id="scrapbook-name"
        value={name}
        onChange={handleNameChange}
        label={isOpening ? "Enter your scrapbook name." : "Create a name for your scrapbook."}
        placeholder="for-u-and-i"
        description={isOpening ? undefined : "No spaces, just dashes. And only numbers and letters please."}
        errorMessage="No spaces, just dashes. And only numbers and letters please."
      />
      {
        !isOpening && (
          <>
            <Field>
              <SwitchButton accessibleLabel="Private scrapbook"
                checked={isPrivate}
                labels={privacyLabels}
                onChange={handlePrivacyChange}
              />
            </Field>
            {
              isPrivate && (
                <Field>
                  <FieldLabel htmlFor="passcode">Create a 4-digit PIN.</FieldLabel>
                  <NumberInput
                    id="passcode"
                    value={passcode}
                    onChange={handlePasscodeChange}
                    aria-invalid={isPasscodeInvalid || undefined}
                    aria-describedby={isPasscodeInvalid ? "passcode-help passcode-error" : "passcode-help"}
                  />
                  {isPasscodeInvalid && (
                    <FieldError id="passcode-error" role="alert">
                      Enter all four digits.
                    </FieldError>
                  )}
                </Field>
              )
            }
          </>
        )
      }
      <Field>
        <Button
          type="submit"
          variant="link"
          className="w-full no-underline hover:underline text-foreground justify-start p-0"
        >
          Enter your scrapbook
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
            <Image className="absolute -top-8 -left-14 z-10" src="/star.png" alt="" width={64} height={64} />
            <Image className="absolute top-2 -left-10 z-10" src="/star.png" alt="" width={64} height={64} />
            <form noValidate onSubmit={handleSubmit}>
              {scrapbookFields}
            </form>
          </Card>
        </div>
      </div>
      <Card className="relative mt-10 mb-6 mr-10 self-end border-0 lg:absolute lg:right-10 lg:bottom-10 lg:m-0" contentClassName="p-4">
        <Tape />
        <LogInButton isOpening={isOpening} onClick={handleModeChange} />
      </Card>
    </>
  );
};
