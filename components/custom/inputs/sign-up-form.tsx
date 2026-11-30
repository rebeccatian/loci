'use client';

import { useCallback, useState } from "react";
import { ArrowRightIcon, LockIcon, LockOpenIcon } from "@phosphor-icons/react";

import FieldInput from "./field-input";
import NumberInput from "./number-input";
import { Button } from "../../ui/button";
import { Field, FieldGroup, FieldLabel, FieldDescription } from "../../ui/field";
import LogInButton from "./log-in-button";
import SwitchButton from "../switches/switch-text";
import { cn } from "@/lib/utils";

const passcodeIndices = [0, 1, 2, 3];
const validNamePattern = /^[a-z0-9-]+$/;
const privacyLabels = [
  <LockOpenIcon size={18} key="unlocked" />,
  <LockIcon size={18} key="locked" />
];

export default function SignUpForm() {
  const [name, setName] = useState<string>('');
  const [passcode, setPasscode] = useState<number[]>([]);
  const [isNameInvalid, setIsNameInvalid] = useState<boolean>(false);
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [isSignedUp, setIsSignedUp] = useState<boolean>(false);
  // TODO: connect backend to save name and passcode, and handle errors

  const handleNameChange = useCallback((value: string) => {
    setIsNameInvalid(!validNamePattern.test(value));
    setName(value);
  }, []);

  const handlePasscodeChange = useCallback((index: number, value: number) => {
    setPasscode((currentPasscode) => {
      const newPasscode = [...currentPasscode];
      newPasscode[index] = value;
      return newPasscode;
    });
  }, []);

  const handlePrivacyChange = useCallback(() => {
    setIsPrivate(prev => !prev)
  }, []);

  const handleModeChange = useCallback(() => {
    setIsSignedUp((current) => !current)
    setName('')
    setIsNameInvalid(false)
  }, []);

  return (
    <FieldGroup className={cn("flex flex-col mx-auto px-4 sm:w-md", isSignedUp ? "gap-4" : 'gap-8')}>
      <FieldInput
        isInvalid={isNameInvalid}
        id="name"
        value={name}
        onChange={handleNameChange}
        label={isSignedUp ? "Enter your scrapbook name." : "Create a name for your scrapbook."}
        placeholder="for-u-and-i"
        description={isSignedUp ? undefined : "No spaces, just dashes. And only numbers and letters please."}
        errorMessage="No spaces, just dashes. And only numbers and letters please."
      />
      {
        !isSignedUp && (
          <>
            <Field>
              <SwitchButton accessibleLabel="Private scrapbook"
                labels={privacyLabels}
                onChange={handlePrivacyChange}
              />
            </Field>
            {
              isPrivate && (
              <Field className="flex flex-col gap-4">
                <FieldLabel htmlFor="passcode">Create a passcode.</FieldLabel>
                <div className="flex gap-4">
                  {
                    passcodeIndices.map((index) => (
                      <NumberInput
                        key={index}
                        id={`passcode-${index}`}
                        value={passcode[index] || 0}
                        onChange={(value) => handlePasscodeChange(index, value)}
                      />
                    ))
                  }
                </div>
                <FieldDescription>
                  A combination lock to guard your secrets.
                </FieldDescription>
              </Field>
              )
            }
          </>
        )
      }
      <Field>
        <Button
          variant="link"
          className="w-full no-underline hover:underline text-foreground hover:text-foreground justify-start p-0"
          onClick={() => {
            if (isNameInvalid || name.length === 0) {
              alert('Please fill out a valid name')
            }
            else {
            const passcodeString = passcode.join('');
              console.log(`Name: ${name}, Passcode: ${passcodeString}`);
              // TODO: send name and passcode to backend for processing
              const currentUrl = new URL(window.location.href);
              currentUrl.pathname = `/${name}`;
              window.location.href = currentUrl.toString();
            }
          }}
        >
          Enter your scrapbook
          <ArrowRightIcon />
        </Button>
        <LogInButton
          isSignedUp={isSignedUp}
          onClick={handleModeChange}
        />
      </Field>
    </FieldGroup>
  );
};
