import { useRef, useMemo } from "react";
import dashboardData from "../../../data/dashboardData.json";
import api from "../../../utils/apiClient/apiClient";
import {
  parseSariaTargetedOrderEditCommand,
  SARIA_AI_ORDER_EDIT_EVENT,
} from "../../../utils/sariaAIOrderEdit";

export const useAIAgentCommands = ({
  input,
  setInput,
  setMessages,
  isLoadingData,
  navigate,
  apiMethods,
  learningMethods,
  userName,
  currentPath,
  pageHistory,
  userRole,
  user,
}) => {
  const debounceTimerRef = useRef(null);
  const typoCacheRef = useRef({});
  const sidebarModules = useMemo(
    () =>
      dashboardData.sections
        .map((section) => {
          const filteredActions = section.actions.filter((action) => {
            if (
              action.link === "/dashboard" ||
              action.link === "/employee/dashboard"
            ) {
              return true;
            }

            if (action.expenseApprovalRequired) {
              return userRole === "Admin" || user?.expenseApprovalAuthority === true;
            }

            if (
              userRole === "Employee" &&
              user?.allowedPermissions &&
              user.allowedPermissions.length > 0
            ) {
              return user.allowedPermissions.some((permission) => {
                const normalizedPermission = permission.startsWith("/")
                  ? permission
                  : `/${permission}`;
                const normalizedLink = action.link.startsWith("/")
                  ? action.link
                  : `/${action.link}`;

                return normalizedLink === normalizedPermission;
              });
            }

            if (!action.roles) return true;
            return action.roles.includes(userRole);
          });

          return { ...section, actions: filteredActions };
        })
        .filter((section) => section.actions.length > 0),
    [userRole, user],
  );

  const SYSTEM_DICTIONARY = [
    "sauda",
    "order",
    "lorry",
    "vehicle",
    "truck",
    "bill",
    "invoice",
    "challan",
    "call",
    "phone",
    "employee",
    "consignee",
    "payment",
    "due",
    "outstanding",
    "commodity",
    "commodities",
    "buyer",
    "seller",
    "bid",
    "bids",
    "participate",
    "active",
    "pending",
    "accepted",
    "today",
    "sidebar",
    "menu",
    "modules",
    "weather",
    "account",
    "status",
    "loading",
    "unloading",
    "dispatch",
  ];

  const getLevenshteinDistance = (a, b, maxDistance = 2) => {
    if (Math.abs(a.length - b.length) > maxDistance) return maxDistance + 1;

    if (a.length > b.length) [a, b] = [b, a];

    const matrix = [];
    for (let i = 0; i <= a.length; i++) matrix[i] = i;

    for (let i = 1; i <= b.length; i++) {
      let prev = i;
      let minRow = Infinity;
      for (let j = 1; j <= a.length; j++) {
        const curr =
          a[j - 1] === b[i - 1]
            ? matrix[j - 1]
            : Math.min(matrix[j - 1], matrix[j], prev) + 1;
        matrix[j - 1] = prev;
        prev = curr;
        if (curr < minRow) minRow = curr;
      }
      matrix[a.length] = prev;
      if (minRow > maxDistance) return maxDistance + 1;
    }
    return matrix[a.length];
  };

  const rectifyTypo = (text) => {
    if (typoCacheRef.current[text]) return typoCacheRef.current[text];

    const typoAliases = {
      saller: "seller",
      byuer: "buyer",
      emploee: "employee",
      employe: "employee",
      cosignee: "consignee",
      phne: "phone",
      cal: "call",
    };
    const words = text.split(/\s+/);
    const correctedWords = words.map((word) => {
      if (word.length < 3 || /^\d+$/.test(word)) return word;
      if (typoAliases[word.toLowerCase()])
        return typoAliases[word.toLowerCase()];

      let bestMatch = word;
      let minDistance = 2;

      for (const term of SYSTEM_DICTIONARY) {
        const distance = getLevenshteinDistance(
          word.toLowerCase(),
          term,
          minDistance,
        );
        if (distance < minDistance) {
          minDistance = distance;
          bestMatch = term;
        }
        if (minDistance === 0) break;
      }
      return bestMatch;
    });

    const result = correctedWords.join(" ");
    typoCacheRef.current[text] = result;
    if (Object.keys(typoCacheRef.current).length > 100) {
      typoCacheRef.current = {};
    }
    return result;
  };

  const findSidebarLink = (query) => {
    const cleanQuery = query.toLowerCase().trim().replace(/\s+/g, "");

    for (const section of sidebarModules) {
      for (const action of section.actions) {
        const actionName = action.name.toLowerCase().replace(/\s+/g, "");
        if (cleanQuery === actionName || action.link === query) {
          return action;
        }
      }
    }

    for (const section of sidebarModules) {
      for (const action of section.actions) {
        const actionName = action.name.toLowerCase().replace(/\s+/g, "");
        if (
          cleanQuery.includes(actionName) ||
          actionName.includes(cleanQuery)
        ) {
          return action;
        }
      }
    }

    for (const section of sidebarModules) {
      const sectionName = section.section.toLowerCase().replace(/\s+/g, "");
      if (
        cleanQuery === sectionName ||
        cleanQuery.includes(sectionName) ||
        sectionName.includes(cleanQuery)
      ) {
        return section.actions[0];
      }
    }
    return null;
  };

  const getContextualNavigationSuggestions = () => {
    const suggestions = [];

    if (currentPath) {
      const currentAction = findSidebarLink(currentPath);
      if (currentAction) {
        for (const section of sidebarModules) {
          if (section.actions.some((a) => a.link === currentPath)) {
            section.actions.forEach((action) => {
              if (action.link !== currentPath && suggestions.length < 2) {
                suggestions.push(`Go to ${action.name}`);
              }
            });
            break;
          }
        }
      }
    }

    if (pageHistory && pageHistory.length > 0) {
      pageHistory.slice(0, 3).forEach((page) => {
        const action = findSidebarLink(page.path);
        if (action) {
          const suggestion = `Go back to ${action.name}`;
          if (!suggestions.includes(suggestion)) {
            suggestions.push(suggestion);
          }
        }
      });
    }

    return suggestions.slice(0, 4);
  };

  const getSidebarSummary = () => {
    let content = "*System Modules & Navigation:*\n\n";
    sidebarModules.forEach((s) => {
      content += `• *${s.section}*: ${s.actions.map((a) => `_${a.name}_`).join(", ")}\n`;
    });
    content +=
      "\n*Tip: Type a module name to get its details here, or ask for specific records like Sauda, Lorry, Buyer, Seller, or Payment details.*";
    return {
      role: "assistant",
      content,
      suggestions: [
        "Buyer List",
        "Loading Entry",
        "Payment List",
        "Add SelfOrder",
      ],
    };
  };

  const getModuleResult = (action) => ({
    role: "assistant",
    content:
      `*${action.name}*\n\n` +
      `• *Section:* ${action.section || "System Module"}\n` +
      `• *Path:* ${action.link}\n` +
      `• *Mode:* Inline result only. I will not redirect automatically.\n\n` +
      `Ask me for the exact data you want from *${action.name}*, and I will provide the result here.`,
    suggestions: [
      "Total sauda today",
      "Active bids",
      "Sauda 1 details",
      "Lorry details",
    ],
  });

  const processCommand = async (cmd) => {
    const {
      trackInteraction,
      checkSafety,
      learningData,
      trainCustomIntent,
      forgetCustomIntent,
    } = learningMethods;

    // Safety Check for harmful content or profanity
    if (checkSafety(cmd)) {
      const warningResponse = {
        role: "assistant",
        content:
          "⚠️ **Warning:** I detected potentially harmful content or inappropriate language in your message. Please keep our conversation professional and focused on system data.",
        suggestions: ["Total sauda today", "Active bids"],
      };
      setMessages((prev) => [...prev, warningResponse]);
      return;
    }

    const rawCmd = cmd.trim().toLowerCase();
    const cleanCmd = rectifyTypo(rawCmd); // Auto-rectify typos
    let response = null;

    const isOrderEditPage =
      /^\/manage-order\/edit-self-order\/[^/]+\/?$/.test(currentPath);
    const targetedOrderEdit = parseSariaTargetedOrderEditCommand(cmd);

    if (targetedOrderEdit) {
      try {
        const orderResponse = await api.get(
          `/self-order?saudaNo=${encodeURIComponent(targetedOrderEdit.saudaNo)}`,
        );
        const responseData = orderResponse.data?.data ?? orderResponse.data;
        const orders = Array.isArray(responseData)
          ? responseData
          : responseData
            ? [responseData]
            : [];
        const order = orders.find(
          (item) => String(item.saudaNo) === targetedOrderEdit.saudaNo,
        );

        if (!order?._id) {
          response = {
            role: "assistant",
            content: `I could not find Sauda ${targetedOrderEdit.saudaNo}. Check the number and try again.`,
            suggestions: ["Show recent saudas", "Total sauda today"],
          };
        } else if (
          isOrderEditPage &&
          currentPath.endsWith(`/${order._id}`)
        ) {
          const editEvent = new CustomEvent(SARIA_AI_ORDER_EDIT_EVENT, {
            cancelable: true,
            detail: { command: targetedOrderEdit.editCommand },
          });
          window.dispatchEvent(editEvent);
          response = {
            role: "assistant",
            content:
              editEvent.detail.response ||
              `I could not apply the requested change to Sauda ${targetedOrderEdit.saudaNo}.`,
            suggestions: ["yes", "no"],
          };
        } else {
          navigate(`/manage-order/edit-self-order/${order._id}`, {
            state: {
              orderData: order,
              aiOrderEditCommand: targetedOrderEdit.editCommand,
            },
          });
          response = {
            role: "assistant",
            content: `Opening Sauda ${targetedOrderEdit.saudaNo} and staging your requested change. I will ask you to confirm before saving.`,
            suggestions: ["yes", "no"],
          };
        }
      } catch (error) {
        console.error("Saria AI order lookup failed:", error);
        response = {
          role: "assistant",
          content: `I could not load Sauda ${targetedOrderEdit.saudaNo}. Please try again.`,
          suggestions: ["Show recent saudas", "Total sauda today"],
        };
      }

      setMessages((prev) => [...prev, response]);
      trackInteraction(cmd, response.content);
      return;
    }

    if (
      isOrderEditPage &&
      (/^(?:please\s+)?(?:change|set|update|edit|clear)\b/i.test(
        cmd.trim(),
      ) ||
        /^(?:yes|no|cancel|confirm|save)\s*[.!]?$/i.test(cmd.trim()))
    ) {
      let resolveResponse;
      const responsePromise = new Promise((resolve) => {
        resolveResponse = resolve;
      });
      const editEvent = new CustomEvent(SARIA_AI_ORDER_EDIT_EVENT, {
        cancelable: true,
        detail: { command: cmd, respond: resolveResponse },
      });
      const wasHandled = window.dispatchEvent(editEvent) === false;
      response = {
        role: "assistant",
        content:
          wasHandled
            ? await responsePromise
            : "I could not connect to the open order form. Reopen Saria AI and try again.",
        suggestions: [
          "yes",
          "no",
          "Sauda no 123, change Commodity to Wheat",
        ],
      };
      setMessages((prev) => [...prev, response]);
      trackInteraction(cmd, response.content);
      return;
    }

    const rememberMatch = rawCmd.match(
      /remember\s+(?:that\s+)?when\s+(?:i\s+)?(?:say|ask)\s+["']?(.+?)["']?\s*,?\s*(?:show|do|open|run)\s+(.+)/i,
    );
    const forgetMatch = rawCmd.match(
      /forget\s+(?:the\s+)?(?:command|rule)?\s*["']?(.+?)["']?$/i,
    );

    if (rememberMatch) {
      const trigger = rememberMatch[1].trim();
      const action = rememberMatch[2].trim();
      trainCustomIntent(trigger, action);
      response = {
        role: "assistant",
        content: `I will remember this after reloads: when you say *${trigger}*, I will *${action}*.`,
        suggestions: [trigger, "Show learned commands", "Train AI"],
      };
    } else if (forgetMatch && forgetCustomIntent) {
      forgetCustomIntent(forgetMatch[1].trim());
      response = {
        role: "assistant",
        content: `I removed the learned command *${forgetMatch[1].trim()}*.`,
        suggestions: ["Train AI", "Show learned commands"],
      };
    }

    if (response) {
      setMessages((prev) => [...prev, response]);
      trackInteraction(cmd, response.content);
      return;
    }

    // Check for custom intents first!
    if (learningData && learningData.customIntents) {
      const matchingCustomIntent = learningData.customIntents.find((intent) =>
        cleanCmd.includes(intent.query),
      );
      if (matchingCustomIntent) {
        // If we have a matching custom intent, try to execute the expected action
        response = {
          role: "assistant",
          content: `Performing: ${matchingCustomIntent.expectedAction}...`,
          suggestions: ["Total sauda today", "Active bids"],
        };
        // Check if expected action is a navigation or known command
        if (matchingCustomIntent.expectedAction.includes("Open")) {
          const sidebarLink = findSidebarLink(
            matchingCustomIntent.expectedAction,
          );
          if (sidebarLink && sidebarLink.link) {
            response = getModuleResult({
              ...sidebarLink,
              section:
                sidebarModules.find((section) =>
                  section.actions.some(
                    (action) => action.link === sidebarLink.link,
                  ),
                )?.section || "System Module",
            });
          }
        }
        setMessages((prev) => [...prev, response]);
        trackInteraction(cmd, response.content);
        return;
      }
    }

    // Handle "Hi" / "Hello" commands
    if (
      cleanCmd === "hi" ||
      cleanCmd === "hello" ||
      cleanCmd === "hey" ||
      cleanCmd.includes("hi there") ||
      cleanCmd.includes("hello there")
    ) {
      response = {
        role: "assistant",
        content: userName
          ? `Welcome Mr ${userName}! I am your Saria AI. How can I help you today?`
          : "Hello! I am your Saria AI. How can I help you today?",
        suggestions: [
          "Show sidebar menu",
          "Total sauda today",
          "Open Buyer List",
          "Active bids",
          "Train AI",
        ],
      };
    }

    // Handle "Train AI" / "Train" commands
    if (cleanCmd.includes("train") || cleanCmd.includes("teach")) {
      response = {
        role: "assistant",
        content:
          "Great! You can train me in two ways: \n1. By giving feedback on my responses, or \n2. By teaching custom commands! For example, you can say: 'When I ask X, do Y'",
        suggestions: [
          "Total sauda today",
          "Active bids",
          "Train custom command",
        ],
      };
    }

    // Handle "Train custom command" / "Custom command" commands
    if (
      cleanCmd.includes("custom command") ||
      cleanCmd.includes("train custom")
    ) {
      response = {
        role: "assistant",
        content:
          "Okay! To train a custom command, say something like: 'When I ask about rate, show highest rate today' or 'When I say go to buyers, open Buyer List'.",
        suggestions: ["Total sauda today", "Active bids"],
      };
    }

    // Handle "When I say X, do Y" pattern for training custom intents
    const trainingMatch = rawCmd.match(
      /when i say (.+), (?:do|show|open|go to) (.+)/i,
    );
    if (trainingMatch) {
      const trigger = trainingMatch[1].trim().toLowerCase();
      const action = trainingMatch[2].trim();
      trainCustomIntent(trigger, action);
      response = {
        role: "assistant",
        content: `Okay! I've learned that when you say '${trigger}', you want me to '${action}'. I'll remember that! 📝`,
        suggestions: ["Total sauda today", "Active bids"],
      };
    }

    // Handle "Go back to..." commands for page history
    if (cleanCmd.includes("go back to") || cleanCmd.includes("back to")) {
      const targetName = cleanCmd
        .replace("go back to", "")
        .replace("back to", "")
        .trim();
      let targetPath = null;

      // Look for matching page in history
      for (const page of pageHistory) {
        const action = findSidebarLink(page.path);
        if (action && action.name.toLowerCase().includes(targetName)) {
          targetPath = page.path;
          break;
        }
      }

      if (!targetPath) {
        // Try to find by path or name directly
        const action = findSidebarLink(targetName);
        if (action) {
          targetPath = action.link;
        }
      }

      if (targetPath) {
        const targetAction = findSidebarLink(targetPath);
        response = {
          ...(targetAction
            ? getModuleResult({
                ...targetAction,
                section:
                  sidebarModules.find((section) =>
                    section.actions.some(
                      (action) => action.link === targetAction.link,
                    ),
                  )?.section || "System Module",
              })
            : {
                role: "assistant",
                content:
                  `I found the page *${targetPath}*, but I will provide results here instead of redirecting.\n\n` +
                  `Ask for the exact data you want from that module.`,
              }),
        };
      } else {
        response = {
          role: "assistant",
          content: `I couldn't find the page "${targetName}" in your history. Try another page!`,
          suggestions: ["Show sidebar menu"],
        };
      }
    }

    // Handle "Show page history" or "Recent pages" commands
    if (
      cleanCmd.includes("page history") ||
      cleanCmd.includes("recent pages") ||
      cleanCmd.includes("history")
    ) {
      if (pageHistory.length === 0) {
        response = {
          role: "assistant",
          content: "No page history available yet!",
        };
      } else {
        let historyText = "*Your Recent Pages:*\n\n";
        pageHistory.slice(0, 5).forEach((page, idx) => {
          const action = findSidebarLink(page.path);
          historyText += `${idx + 1}. ${action?.name || page.path}\n`;
        });
        historyText += "\nUse 'Go back to [page name]' to navigate!";
        response = {
          role: "assistant",
          content: historyText,
          suggestions: pageHistory
            .slice(1, 3)
            .map((page) => {
              const action = findSidebarLink(page.path);
              return action ? `Go back to ${action.name}` : null;
            })
            .filter(Boolean),
        };
      }
    }

    if (cleanCmd !== rawCmd) {
      console.log(`Auto-corrected: "${rawCmd}" -> "${cleanCmd}"`);
    }

    if (
      cleanCmd === "sidebar" ||
      cleanCmd === "menu" ||
      cleanCmd === "modules" ||
      cleanCmd.includes("all modules") ||
      cleanCmd.includes("sidebar menu") ||
      cleanCmd.includes("show modules")
    ) {
      response = getSidebarSummary();
    } else {
      const sidebarAction = findSidebarLink(cleanCmd);
      if (sidebarAction) {
        const isDirectNameMatch =
          cleanCmd === sidebarAction.name.toLowerCase() ||
          cleanCmd === sidebarAction.name.toLowerCase().replace(/\s+/g, "");
        const hasNavigationKeyword =
          cleanCmd.includes("go to") ||
          cleanCmd.includes("open") ||
          cleanCmd.includes("show") ||
          cleanCmd.includes("navigate");

        if (isDirectNameMatch || hasNavigationKeyword) {
          response = getModuleResult({
            ...sidebarAction,
            section:
              sidebarModules.find((section) =>
                section.actions.some(
                  (action) => action.link === sidebarAction.link,
                ),
              )?.section || "System Module",
          });
        }
      }
    }

    if (response) {
      setMessages((prev) => [...prev, response]);
      trackInteraction(cmd, response.content); // Track interaction with response context
      return;
    }

    const saudaMatch =
      cleanCmd.match(/(?:sauda|order)\s*(?:no|number)?\s*[:\s]*(\d+)/i) ||
      cleanCmd.match(/(\d+)\s*(?:sauda|order)/i);

    const lorryMatch = cleanCmd.match(
      /(?:lorry|vehicle|truck)\s*(?:no|number)?\s*[:\s]*([a-z0-9\s]{4,})/i,
    );
    const billMatch = cleanCmd.match(
      /(?:bill|invoice|challan)\s*(?:no|number)?\s*[:\s]*(\d+)/i,
    );
    const addLoadingMatch = cleanCmd.match(
      /(?:add|create)\s*(?:loading|entry)\s*(?:for|on)?\s*(?:sauda)?\s*[:\s]*(\d+)/i,
    );
    const stateMatch = cleanCmd.match(/(?:state|from)\s+([a-z\s]{3,})/i);

    const dateMatch =
      cleanCmd.match(/(\d{1,2}[/-]\d{1,2}[/-]\d{2,4})/) ||
      cleanCmd.match(
        /(\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*\d{0,4})/i,
      );

    const companyMatch = cleanCmd.match(
      /(?:status of|company)\s+([a-z0-9\s]+)/i,
    );
    const interactionMatch = cleanCmd.match(
      /(?:interactions for|bid info for)\s+([a-z0-9\s]+)/i,
    );
    const downloadLorryMatch = cleanCmd.match(
      /(?:download lorry report|generate lorry report)\s*([a-z0-9\s]+)/i,
    );
    const financeReportMatch = cleanCmd.match(
      /(?:finance|sauda adjustment|adjustment)\s+(?:report|summary|status)/i,
    );
    const paymentReportMatch = cleanCmd.match(
      /(?:payment|due|outstanding)\s+(?:(?:status\s+)?report|list)/i,
    );
    const appReportMatch = cleanCmd.match(
      /(?:generate|show|display)\s+(?:the\s+)?(?:app|system|overall)\s+report/i,
    );
    const reminderMatch = cleanCmd.match(
      /(?:check|show|create|generate)?\s*(?:sauda|order)?\s*(?:reminder|follow[- ]?up)\s*(?:for)?\s*(?:sauda|order)?\s*(\d+)/i,
    );
    const callMatch = cleanCmd.match(
      /(?:call|phone|dial)\s+(buyer|seller|employee)\s+(.+)/i,
    );
    const emailTargetMatch = cleanCmd.match(/\bto\s+(buyer|seller)\s+(.+)$/i);
    const emailSaudaMatch = cleanCmd.match(
      /\bsend\b.*?\b(?:sauda|order)\s*(?:no|number)?\s*[:#]?\s*(\d+)/i,
    );
    const emailLorryMatch = cleanCmd.match(
      /\b(?:lorry|vehicle|truck)\s*(?:no|number)?\s*[:#-]?\s*([a-z0-9-]+)/i,
    );
    const moreTopSellersMatch = cleanCmd.match(
      /(?:show|give|get)\s+more\s+(?:top\s+)?sellers?\s+(?:for|of)\s+(?:consignee\s+)?(.+)/i,
    );
    const topSellersMatch = cleanCmd.match(
      /(?:show|give|get)?\s*(?:top|best)\s+sellers?\s+(?:for|of)\s+(?:consignee\s+)?(.+)/i,
    );
    const bidComponentMatch = cleanCmd.match(
      /(?:analyze|break down|components of)\s+([a-z0-9\s]+)\s+bid/i,
    );
    const buyerMatch = cleanCmd.match(/(?:buyer)\s+([a-z0-9\s]+)/i);
    const sellerMatch = cleanCmd.match(/(?:seller)\s+([a-z0-9\s]+)/i);

    const dueMatch =
      cleanCmd.match(
        /(?:due|outstanding)\s*(?:sauda|amount|list)?\s*(?:for|of)?\s+([a-z0-9\s]+)/i,
      ) ||
      cleanCmd.match(
        /([a-z0-9\s]+)\s+(?:due|outstanding)\s*(?:sauda|amount|list)?/i,
      );

    const pendingMatch =
      cleanCmd.match(
        /(?:pending)\s*(?:sauda|order|list)?\s*(?:for|of|on)?\s+([a-z0-9\s]+)/i,
      ) ||
      cleanCmd.match(/([a-z0-9\s]+)\s+(?:pending)\s*(?:sauda|order|list)?/i);

    const companyConsigneeMatch = cleanCmd.match(
      /(?:sauda|order)?\s*(?:for|on)?\s*company\s+([a-z0-9\s]+)\s*(?:to|and|consignee)?\s*consignee\s+([a-z0-9\s]+)/i,
    );
    const relationshipMatch =
      cleanCmd.match(
        /(?:relationship|trade|info)\s*(?:between|for)?\s*buyer\s+([a-z0-9\s]+)\s*(?:and|with)?\s*seller\s+([a-z0-9\s]+)/i,
      ) ||
      cleanCmd.match(
        /buyer\s+([a-z0-9\s]+)\s*(?:and|with)?\s*seller\s+([a-z0-9\s]+)/i,
      );

    if (cleanCmd.includes("commodity") || cleanCmd.includes("commodities")) {
      response = await apiMethods.fetchCommodities();
    } else if (
      cleanCmd.includes("send") &&
      (emailTargetMatch || emailSaudaMatch)
    ) {
      const targetType = emailTargetMatch?.[1].toLowerCase() || "both";
      const targetName = emailTargetMatch?.[2].trim() || "";
      const reportType = cleanCmd.includes("claim")
        ? "Claim"
        : cleanCmd.includes("payment") || cleanCmd.includes("ledger")
          ? "Payment"
          : "Sauda";
      const requestedSauda = cleanCmd.match(
        /(?:sauda|order)\s*(?:no|number)?\s*[:#]?\s*(\d+)/i,
      )?.[1];
      const requestedLorry = emailLorryMatch?.[1];
      response = await apiMethods.prepareEmailReport({
        reportType,
        targetType,
        targetName,
        saudaNo: requestedSauda,
        lorryNo: requestedLorry,
      });
    } else if (callMatch) {
      response = await apiMethods.fetchContactForCall(
        callMatch[2].trim(),
        callMatch[1],
      );
    } else if (moreTopSellersMatch) {
      response = await apiMethods.fetchTopSellersByConsignee(
        moreTopSellersMatch[1].trim(),
        true,
      );
    } else if (topSellersMatch) {
      response = await apiMethods.fetchTopSellersByConsignee(
        topSellersMatch[1].trim(),
      );
    } else if (financeReportMatch) {
      response = await apiMethods.fetchFinanceReport();
    } else if (paymentReportMatch) {
      response = await apiMethods.fetchPaymentStatusReport();
    } else if (appReportMatch || cleanCmd === "generate report") {
      response = await apiMethods.fetchAccountStatus();
    } else if (reminderMatch) {
      response = await apiMethods.fetchSaudaReminderReport(reminderMatch[1]);
    } else if (
      cleanCmd.includes("current sauda") ||
      cleanCmd.includes("last sauda")
    ) {
      response = await apiMethods.fetchLastSauda();
    } else if (cleanCmd.includes("account status")) {
      response = await apiMethods.fetchAccountStatus();
    } else if (cleanCmd.includes("weather")) {
      response = await apiMethods.fetchWeather();
    } else if (companyConsigneeMatch) {
      response = await apiMethods.fetchSaudasByCompanyAndConsignee(
        companyConsigneeMatch[1].trim(),
        companyConsigneeMatch[2].trim(),
      );
    } else if (relationshipMatch) {
      response = await apiMethods.fetchRelationshipContext(
        relationshipMatch[1].trim(),
        relationshipMatch[2].trim(),
      );
    } else if (dueMatch && !cleanCmd.includes("sauda no")) {
      response = await apiMethods.fetchSellerSaudaStatus(
        dueMatch[1].trim(),
        "due",
      );
    } else if (pendingMatch && !cleanCmd.includes("sauda no")) {
      response = await apiMethods.fetchPendingSaudaByEntity(
        pendingMatch[1].trim(),
      );
    } else if (cleanCmd.includes("contact") && !buyerMatch && !sellerMatch) {
      response = {
        role: "assistant",
        content:
          `*Saria AI Contact Support*\n\n` +
          `• *Admin Hotline:* +91 98765 43210\n` +
          `• *Tech Support:* info@hSariafood.com\n` +
          `• *Operating Hours:* 10:00 AM - 07:00 PM` +
          `• *Website:* https://www.hSariafood.com`,
      };
    } else if (downloadLorryMatch) {
      const lNo = downloadLorryMatch[1].trim();
      response = await apiMethods.fetchLorryDetails(lNo);
      if (response?.content) {
        response.content = `*Lorry ${lNo} Result:*\n\n` + response.content;
      }
    } else if (bidComponentMatch) {
      response = await apiMethods.fetchBidComponentAnalysis(
        bidComponentMatch[1].trim(),
      );
    } else if (addLoadingMatch) {
      const sNo = addLoadingMatch[1];
      response = await apiMethods.fetchSaudaDetails(sNo);
      if (response?.content) {
        response.content = `*Sauda ${sNo} Result:*\n\n` + response.content;
      }
    } else if (buyerMatch) {
      const details = await apiMethods.fetchFullPartnerDetails(
        buyerMatch[1].trim(),
        "Buyer",
      );
      response = details || {
        role: "assistant",
        content: `I couldn't find any Buyer matching "*${buyerMatch[1].trim()}*".`,
      };
    } else if (sellerMatch) {
      const details = await apiMethods.fetchFullPartnerDetails(
        sellerMatch[1].trim(),
        "Seller",
      );
      response = details || {
        role: "assistant",
        content: `I couldn't find any Seller matching "*${sellerMatch[1].trim()}*".`,
      };
    } else if (saudaMatch && billMatch && dateMatch) {
      response = await apiMethods.fetchSaudaDetails(saudaMatch[1]);
      if (response && response.content) {
        response.content =
          `*Cross-Referencing Sauda ${saudaMatch[1]}, Bill ${billMatch[1]} for ${dateMatch[1]}*\n\n` +
          response.content;
      }
    } else if (cleanCmd.includes("loading entry for sauda") && saudaMatch) {
      response = await apiMethods.fetchLoadingEntriesBySauda(saudaMatch[1]);
    } else if (
      saudaMatch &&
      (cleanCmd.includes("payment") || cleanCmd.includes("payemnt"))
    ) {
      response = await apiMethods.fetchSaudaPayment(saudaMatch[1]);
    } else if (saudaMatch) {
      response = await apiMethods.fetchSaudaDetails(saudaMatch[1]);
    } else if (billMatch) {
      response = await apiMethods.fetchDetailsByBillNo(billMatch[1].trim());
    } else if (dateMatch) {
      response = await apiMethods.fetchDetailsByDate(dateMatch[1]);
    } else if (lorryMatch) {
      response = await apiMethods.fetchLorryDetails(lorryMatch[1].trim());
    } else if (stateMatch && !cleanCmd.includes("loading from")) {
      response = await apiMethods.fetchDetailsByState(stateMatch[1].trim());
    } else if (
      cleanCmd.includes("total sauda today") ||
      (cleanCmd.includes("sauda") && cleanCmd.includes("today"))
    ) {
      response = await apiMethods.fetchTodaySaudas();
    } else if (
      cleanCmd.includes("active bids") ||
      cleanCmd.includes("show bids")
    ) {
      response = await apiMethods.fetchActiveBids();
    } else if (interactionMatch) {
      response = await apiMethods.fetchBidInteractions(
        interactionMatch[1].trim(),
      );
    } else if (companyMatch) {
      const details = await apiMethods.fetchFullCompanyDetails(
        companyMatch[1].trim(),
      );
      response = details || {
        role: "assistant",
        content: `No records for company *${companyMatch[1].trim()}*.`,
      };
    } else if (
      cleanCmd.includes("rate") &&
      (cleanCmd.includes("today") ||
        cleanCmd.includes("loading") ||
        cleanCmd.includes("highest") ||
        cleanCmd.includes("bid"))
    ) {
      if (cleanCmd.includes("bid") || cleanCmd.includes("list")) {
        response = await apiMethods.fetchBidRateAnalysis();
      } else {
        response = await apiMethods.fetchTodayRate();
      }
    } else if (cleanCmd.length >= 3) {
      response = await apiMethods.universalDeepSearch(cleanCmd);
    } else {
      response = {
        role: "assistant",
        content:
          "I'm not sure how to help. Try asking for *Sauda details*, *Vehicle No*, *Regional Status*, or *Market Highs*.",
        suggestions: ["Total sauda today", "Highest rate today", "Active bids"],
      };
    }

    setMessages((prev) => [...prev, response]);

    if (response && response.content) {
      if (cleanCmd !== rawCmd) {
        response.content =
          `_Showing results for "${cleanCmd}"_\n\n` + response.content;
      }
      trackInteraction(cmd, response.content);
    }
  };

  const handleSend = (text, immediate = false) => {
    const userMessage = text || input.trim();
    if (!userMessage) return;

    if (debounceTimerRef.current) clearTimeout(debounceTimerRef.current);

    const sendMessage = () => {
      setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
      setInput("");
      processCommand(userMessage);
    };

    if (immediate) {
      sendMessage();
    } else {
      debounceTimerRef.current = setTimeout(sendMessage, 150); // Reduced from 300ms to 150ms for better responsiveness
    }
  };

  return { handleSend, processCommand };
};
