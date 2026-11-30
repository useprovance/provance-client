import { Play, Clock, Webhook } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type TriggerDefinition = {
  id: `trigger/${"manual" | "schedule" | "webhook"}`;
  label: string;
  description: string;
  icon: LucideIcon;
};

export const TRIGGERS: TriggerDefinition[] = [
  {
    id: "trigger/manual",
    label: "Run manually",
    description: "Start this workflow by clicking the Run button",
    icon: Play,
  },
  {
    id: "trigger/schedule",
    label: "On a schedule",
    description: "Run automatically on a time interval you set",
    icon: Clock,
  },
  {
    id: "trigger/webhook",
    label: "On webhook",
    description: "Run when an external service sends a request to your URL",
    icon: Webhook,
  },
];
