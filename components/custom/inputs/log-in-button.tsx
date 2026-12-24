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
      variant="link"
      className="justify-start p-0 text-foreground no-underline hover:underline"
    >
      {isExisting ? "Create a new scrapbook" : "Already have a scrapbook?"}
    </Button>
  );
}
