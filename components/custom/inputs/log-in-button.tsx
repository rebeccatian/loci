"use client";

import { Button } from "../../ui/button";

type LogInButtonProps = {
  isExisting: boolean;
  onClick: () => void;
};

export default function LogInButton({ isExisting, onClick }: LogInButtonProps) {
  return (
    <Button
      type="button"
      aria-controls="scrapbook-fields"
      onClick={onClick}
      variant="text"
    >
      {isExisting ? "Create a new scrapbook" : "Already have a scrapbook?"}
    </Button>
  );
}
