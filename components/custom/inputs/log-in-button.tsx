"use client";

import { Button } from "../../ui/button";

type LogInButtonProps = {
  isSignedUp: boolean;
  onClick: () => void;
};

export default function LogInButton({ isSignedUp, onClick }: LogInButtonProps) {
  return (
    <Button
      type="button"
      onClick={onClick}
      variant="link"
      className="p-0 justify-start opacity-50 no-underline hover:underline hover:opacity-100"
    >
      {isSignedUp ? "Create a new scrapbook." : "Already have a scrapbook?"}
    </Button>
  );
}
