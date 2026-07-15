import React from "react";
import { Box, Text } from "ink";

export const WelcomeBox: React.FC = () => (
  <Box
    flexDirection="column"
    borderStyle="round"
    borderColor="cyan"
    paddingX={2}
    paddingY={1}
  >
    <Text bold color="cyan">
      模拟聊天机器人
    </Text>
    <Text> </Text>
    <Text>
      已进入聊天界面。聊天记录会自动追加到本地日志，可按日期或关键字检索。
    </Text>
    <Text> </Text>
    <Text dimColor>
      输入消息开始对话；使用 /history 查看记录，/search 搜索记录。
    </Text>
  </Box>
);
