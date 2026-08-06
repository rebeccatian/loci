'use client';

import { useState } from "react";

import FieldInput from "./field-input";
import NumberInput from "./number-input";
import { Button } from "../../ui/button";
import { Field, FieldGroup, FieldLabel, FieldDescription } from "../../ui/field";
import { ArrowRightIcon } from "@phosphor-icons/react";

export default function SignUpForm() {
  const [name, setName] = useState<string>('');
  const [passcode, setPasscode] = useState<number[]>([]);
  const [isNameInvalid, setIsNameInvalid] = useState<boolean>(false);
  const [isSignedUp, setisSignedUp] = useState<boolean>(false);
  // TODO: connect backend to save name and passcode, and handle errors

  const handleNameChange = (value: string) => {
    const regex = /^[a-z0-9-]+$/;
    if (!regex.test(value)) {
      setIsNameInvalid(true);
    } else {
      setIsNameInvalid(false);
    }

    setName(value);
  }

  const handlePasscodeChange = (index: number, value: number) => {
    const newPasscode = [...passcode];
    newPasscode[index] = value;
    setPasscode(newPasscode);
  }

  return (
    <FieldGroup className="flex flex-col gap-8 mx-auto w-md">
      <FieldInput
        isInvalid={isNameInvalid}
        id="name"
        value={name}
        onChange={handleNameChange}
        label={isSignedUp ? "Enter your scrapbook name." : "Create a name for your scrapbook."}
        placeholder="for-u-and-i"
        description={isSignedUp ? undefined : "No spaces, just dashes. And only numbers and letters please."}
        errorMessage="You hate me. Refer to above."
      />
      {
        !isSignedUp && (
          <Field className="flex flex-col gap-4">
            <FieldLabel htmlFor="passcode">Create a passcode.</FieldLabel>
            <div className="flex gap-4">
              {
                [0, 1, 2, 3].map((index) => (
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
      <Field>
        <Button
          disabled={isNameInvalid || name.length === 0 || (!isSignedUp && passcode.length < 4)}
          variant="outline"
          className="w-full"
          onClick={() => {
            const passcodeString = passcode.join('');
            console.log(`Name: ${name}, Passcode: ${passcodeString}`);
            // TODO: send name and passcode to backend for processing
            const currentUrl = new URL(window.location.href);
            currentUrl.pathname = `/${name}`;
            window.location.href = currentUrl.toString();
          }}
        >
          Enter your scrapbook
          <ArrowRightIcon />
        </Button>
        <Button onClick={() => setisSignedUp(prev => !prev)} variant="link">
          {isSignedUp ? "Create a new scrapbook." : "Already have a scrapbook?"}
        </Button>
      </Field>
    </FieldGroup>
  );
};