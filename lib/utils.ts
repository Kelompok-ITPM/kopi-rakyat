import { createCn } from "cn/config";

export const cn = createCn({
  extend: {
    classGroups: {
      "font-size": [
        {
          text: [
            "display-hero",
            "display-chapter",
            "display-section",
            "display-page",
          ],
        },
      ],
    },
  },
});
