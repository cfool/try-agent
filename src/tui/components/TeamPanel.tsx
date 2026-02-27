import React, { useState, useEffect } from "react";
import { Box, Text } from "ink";
import type { MemberStatus } from "../../team/team-types.js";

export interface TeamMemberDisplay {
  name: string;
  role: string;
  status: MemberStatus;
  isLeader: boolean;
}

export interface TeamPanelInfo {
  teamName: string;
  members: TeamMemberDisplay[];
}

interface TeamPanelProps {
  team: TeamPanelInfo | null;
}

const SPINNER_FRAMES = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];

const BusySpinner: React.FC = () => {
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setFrame((prev) => (prev + 1) % SPINNER_FRAMES.length);
    }, 80);
    return () => clearInterval(timer);
  }, []);

  return <Text color="yellow">{SPINNER_FRAMES[frame]}</Text>;
};

function statusIcon(status: MemberStatus): React.ReactNode {
  switch (status) {
    case "busy":
      return <BusySpinner />;
    case "idle":
      return <Text color="green">●</Text>;
    case "shutdown":
      return <Text color="gray">○</Text>;
  }
}

function statusColor(status: MemberStatus): string {
  switch (status) {
    case "busy":
      return "yellow";
    case "idle":
      return "green";
    case "shutdown":
      return "gray";
  }
}

const MemberRow: React.FC<{ member: TeamMemberDisplay }> = ({ member }) => {
  return (
    <Box gap={1}>
      {statusIcon(member.status)}
      <Text bold color={member.isLeader ? "cyan" : "white"}>
        {member.name}
      </Text>
      <Text dimColor>({member.role})</Text>
      <Text color={statusColor(member.status)}>{member.status}</Text>
    </Box>
  );
};

export const TeamPanel: React.FC<TeamPanelProps> = ({ team }) => {
  if (!team) return null;

  const busyCount = team.members.filter((m) => m.status === "busy").length;
  const idleCount = team.members.filter((m) => m.status === "idle").length;

  return (
    <Box
      flexDirection="column"
      borderStyle="round"
      borderColor="magenta"
      paddingX={1}
    >
      <Box gap={1}>
        <Text bold color="magenta">
          Team: {team.teamName}
        </Text>
        <Text dimColor>
          ({team.members.length} members: {busyCount} busy, {idleCount} idle)
        </Text>
      </Box>
      {team.members.map((member) => (
        <MemberRow key={member.name} member={member} />
      ))}
    </Box>
  );
};
