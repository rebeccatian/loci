"use client";

import { Button } from "../../ui/button";

type LogInButtonProps = {
  isOpening: boolean;
  onClick: () => void;
};

export default function LogInButton({ isOpening, onClick }: LogInButtonProps) {
  return (
    <Button
      type="button"
      aria-controls="scrapbook-fields"
      onClick={onClick}
      variant="link"
      className="justify-start p-0 text-foreground no-underline hover:underline"
    >
      {isOpening ? "Create a new scrapbook" : "Already have a scrapbook?"}
    </Button>
  );
}
