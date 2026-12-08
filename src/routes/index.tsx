import { createFileRoute } from "@tanstack/react-router";
import { RogueGame } from "@/components/rogue-game";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <RogueGame />;
}
