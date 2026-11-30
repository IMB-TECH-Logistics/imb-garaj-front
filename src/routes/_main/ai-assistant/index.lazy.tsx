import AiAssistantPage from "@/pages/ai-assistant"
import { createLazyFileRoute } from "@tanstack/react-router"

export const Route = createLazyFileRoute("/_main/ai-assistant/")({
    component: AiAssistantPage,
})
