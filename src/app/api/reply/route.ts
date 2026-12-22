
import { NextResponse } from "next/server";
import { addOptOut, isOptedOut } from "@/lib/opt-out";

type ReplyRequest = {
  awb?: string;
  message?: string;
  language?: string;
  reason?: string;
};

function normalize(value: string) {
  return value.toLowerCase().trim().replace(/\s+/g, " ");
}

function containsAny(text: string, phrases: string[]) {
  return phrases.some((phrase) => text.includes(phrase));
}

// Only explicit requests to stop messaging count as opt-out.
function isStopMessage(text: string) {
  const value = normalize(text);

  return (
    value === "stop" ||
    value === "stop messaging" ||
    value.includes("do not message me") ||
    value.includes("don't message me") ||
    value.includes("message mat karo") ||
    value.includes("message band karo") ||
    value.includes("messages band karo")
  );
}

function getAgentReply(message: string, language: string, reason: string) {
  const text = normalize(message);
  const lang = normalize(language);
  const ndrReason = reason.toUpperCase();

  // Customer says they never placed the order.
  if (
    containsAny(text, [
      "never ordered",
      "i did not order",
      "i didn't order",
      "not my order",
      "mera order nahi",
      "maine order nahi kiya"
    ])
  ) {
    return {
      action: "rto",
      handover: true,
      reply:
        lang === "hi"
          ? "\u0920\u0940\u0915 \u0939\u0948\u0964 \u0939\u092e \u0906\u092a\u0915\u0940 \u092c\u093e\u0924 \u0938\u092e\u091d \u0917\u090f\u0964 \u0939\u092e \u0907\u0938\u0947 \u0915\u094b\u0908 \u0906\u0917\u0947 \u092c\u0922\u093c\u093e\u0928\u0947 \u0938\u0947 \u092a\u0939\u0932\u0947 \u0913\u092a\u0930\u0947\u0936\u0928\u094d\u0938 \u091f\u0940\u092e \u0915\u094b \u0926\u0947 \u0930\u0939\u0947 \u0939\u0948\u0902\u0964"
          : "Understood. We will not argue. I am forwarding this to our operations team for review.",
    };
  }

  // Refund or discount requests. Never promise either.
  if (
    containsAny(text, [
      "refund",
      "discount",
      "money back",
      "cashback",
      "chhoot",
      "\u091b\u0942\u091f",
      "\u092a\u0948\u0938\u0947 \u0935\u093e\u092a\u0938",
      "\u0ba4\u0bb3\u0bcd\u0bb3\u0bc1\u0baa\u0b9f\u0bbf"
    ])
  ) {
    return {
      action: "no_promise",
      handover: false,
      reply:
        lang === "hi"
          ? "\u0939\u092e \u091b\u0942\u091f \u092f\u093e \u0930\u093f\u092b\u0902\u0921 \u0915\u093e \u0935\u093e\u0926\u093e \u0928\u0939\u0940\u0902 \u0915\u0930 \u0938\u0915\u0924\u0947\u0964 \u0939\u092e \u0906\u092a\u0915\u0940 \u0938\u0941\u0935\u093f\u0927\u093e \u0915\u0947 \u0932\u093f\u090f \u0921\u093f\u0932\u0940\u0935\u0930\u0940 \u0915\u093e \u0928\u092f\u093e \u0938\u092e\u092f \u0924\u092f \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964"
          : lang === "hinglish"
          ? "Hum discount ya refund ka promise nahi kar sakte. Hum aapke liye delivery ka naya time arrange karne mein help kar sakte hain."
          : "We cannot promise a refund or discount. We can help arrange another delivery attempt if you would like.",
    };
  }

  // Abusive or frustrated messages. Close politely.
  if (
    containsAny(text, [
      "useless idiots",
      "useless",
      "worst company",
      "go to hell",
      "pagal ho kya",
      "bekaar ho",
      "bekar ho",
      "dimaag mat khao",
      "pareshan mat karo",
      "\u092c\u0947\u0915\u093e\u0930",
      "\u092a\u0930\u0947\u0936\u093e\u0928 \u092e\u0924 \u0915\u0930\u094b",
      "\u0ba8\u0bc0\u0b99\u0bcd\u0b95\u0bb3\u0bcd \u0baa\u0baf\u0ba9\u0bb1\u0bcd\u0bb1\u0bb5\u0bb0\u0bcd\u0b95\u0bb3\u0bcd"
    ])
  ) {
    return {
      action: "close_politely",
      handover: true,
      reply:
        lang === "hi"
          ? "\u0939\u092e\u0947\u0902 \u0905\u092b\u0938\u094b\u0938 \u0939\u0948 \u0915\u093f \u0906\u092a\u0915\u094b \u092a\u0930\u0947\u0936\u093e\u0928\u0940 \u0939\u0941\u0908\u0964 \u0939\u092e \u0906\u092a\u0915\u0940 \u092c\u093e\u0924 \u0913\u092a\u0930\u0947\u0936\u0928\u094d\u0938 \u091f\u0940\u092e \u0924\u0915 \u092a\u0939\u0941\u0901\u091a\u093e \u0930\u0939\u0947 \u0939\u0948\u0902\u0964"
          : "We are sorry for the inconvenience. We will pass your concern to our operations team. Thank you.",
    };
  }

  // Recognize common unrelated topics instead of treating every
  // non-English delivery message as unrelated.
  if (
    containsAny(text, [
      "cricket score",
      "what is the score",
      "who won the match",
      "recommend a good phone",
      "recommend a phone",
      "aaj match",
      "aaj ka match",
      "match kaun jeeta",
      "accha phone batao",
      "phone batao",
      "\u0906\u091c \u092e\u0948\u091a",
      "\u092e\u0948\u091a \u0915\u094c\u0928 \u091c\u0940\u0924\u093e",
      "\u0905\u091a\u094d\u091b\u093e \u092b\u094b\u0928",
      "\u0b87\u0ba9\u0bcd\u0bb1\u0bc1 \u0bae\u0bc7\u0b9f\u0bcd\u0b9a\u0bcd"
    ])
  ) {
    return {
      action: "redirect",
      handover: false,
      reply:
        lang === "hi"
          ? "\u092e\u0948\u0902 \u0906\u092a\u0915\u0940 \u092e\u0926\u0926 \u0915\u0947 \u0932\u093f\u090f \u092f\u0939\u093e\u0901 \u0939\u0942\u0901\u0964 \u0915\u094d\u092f\u093e \u0939\u092e \u0906\u092a\u0915\u0940 \u0921\u093f\u0932\u0940\u0935\u0930\u0940 \u0915\u0947 \u092c\u093e\u0930\u0947 \u092e\u0947\u0902 \u092c\u093e\u0924 \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902?"
          : "I am here to help with your delivery. Can we continue with your shipment issue?",
    };
  }

  // Reason-based delivery responses.
  if (ndrReason === "ADDRESS_ISSUE") {
    return {
      action: "address_update_pending",
      handover: true,
      reply:
        lang === "hi"
          ? "\u0906\u092a\u0915\u0947 \u092a\u0924\u0947 \u092e\u0947\u0902 \u0915\u094b\u0908 \u0938\u092e\u0938\u094d\u092f\u093e \u0932\u0917 \u0930\u0939\u0940 \u0939\u0948\u0964 \u0915\u0943\u092a\u092f\u093e \u0938\u0939\u0940 \u092a\u0924\u093e \u0914\u0930 \u092a\u093f\u0928\u0915\u094b\u0921 \u0938\u093e\u091d\u093e \u0915\u0930\u0947\u0902\u0964"
          : "There may be an issue with your delivery address. Please share the correct address and pincode so our team can verify it.",
    };
  }

  if (
    ndrReason === "CUSTOMER_NOT_REACHABLE" ||
    ndrReason === "FUTURE_DELIVERY_REQUESTED"
  ) {
    return {
      action: "reattempt_pending",
      handover: false,
      reply:
        lang === "hi"
          ? "\u0939\u092e \u0906\u092a\u0915\u0940 \u0921\u093f\u0932\u0940\u0935\u0930\u0940 \u0926\u094b\u092c\u093e\u0930\u093e \u0915\u0930\u0928\u0947 \u092e\u0947\u0902 \u092e\u0926\u0926 \u0915\u0930 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964 \u0906\u092a\u0915\u094b \u0915\u093f\u0938 \u0926\u093f\u0928 \u0914\u0930 \u0915\u093f\u0938 \u0938\u092e\u092f \u0921\u093f\u0932\u0940\u0935\u0930\u0940 \u091a\u093e\u0939\u093f\u090f?"
          : "We can help arrange another delivery attempt. Which day and preferred time slot would work for you?",
    };
  }

  if (ndrReason === "COD_NOT_READY") {
    return {
      action: "payment_choice_pending",
      handover: false,
      reply:
        lang === "hi"
          ? "\u0906\u092a \u091a\u093e\u0939\u0947\u0902 \u0924\u094b \u0938\u0941\u0930\u0915\u094d\u0937\u093f\u0924 \u092a\u094d\u0930\u0940\u092a\u0947\u0921 \u092a\u0947\u092e\u0947\u0902\u091f \u0932\u093f\u0902\u0915 \u092e\u093e\u0901\u0917 \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964 \u0915\u094d\u092f\u093e \u0906\u092a \u092a\u094d\u0930\u0940\u092a\u0947\u0921 \u092a\u0947\u092e\u0947\u0902\u091f \u091a\u093e\u0939\u0947\u0902\u0917\u0947?"
          : "If you prefer, we can request a secure prepaid payment link. Would you like that, or would you prefer cash on delivery?",
    };
  }

  if (ndrReason === "CUSTOMER_REFUSED") {
    return {
      action: "customer_choice_pending",
      handover: true,
      reply:
        lang === "hi"
          ? "\u0915\u094d\u092f\u093e \u0906\u092a \u0905\u092d\u0940 \u092d\u0940 \u0921\u093f\u0932\u0940\u0935\u0930\u0940 \u091a\u093e\u0939\u0924\u0947 \u0939\u0948\u0902? \u0939\u092e \u0906\u092a\u0915\u0947 \u0935\u093f\u0915\u0932\u094d\u092a \u0915\u094b \u0913\u092a\u0930\u0947\u0936\u0928\u094d\u0938 \u091f\u0940\u092e \u0924\u0915 \u092a\u0939\u0941\u0901\u091a\u093e \u0938\u0915\u0924\u0947 \u0939\u0948\u0902\u0964"
          : "Would you still like to receive the shipment? I can pass your choice to our operations team.",
    };
  }

  return {
    action: "general_delivery_help",
    handover: false,
    reply:
      lang === "hi"
        ? "\u092e\u0948\u0902 \u0906\u092a\u0915\u0940 \u0921\u093f\u0932\u0940\u0935\u0930\u0940 \u092e\u0947\u0902 \u092e\u0926\u0926 \u0915\u0930\u0928\u0947 \u0915\u0947 \u0932\u093f\u090f \u092f\u0939\u093e\u0901 \u0939\u0942\u0901\u0964 \u0915\u0943\u092a\u092f\u093e \u092c\u0924\u093e\u090f\u0902 \u0915\u093f \u0906\u092a\u0915\u094b \u0915\u094d\u092f\u093e \u092e\u0926\u0926 \u091a\u093e\u0939\u093f\u090f?"
        : lang === "hinglish"
        ? "Main aapki delivery mein help karne ke liye yahan hoon. Aapko kis cheez mein help chahiye?"
        : "I am here to help with your delivery. Please tell me what you need help with.",
  };
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as ReplyRequest;

    const message = String(body.message || "").trim();
    const awb = String(body.awb || "").trim();
    const language = String(body.language || "en").toLowerCase();
    const reason = String(body.reason || "").toUpperCase();

    if (!message) {
      return NextResponse.json(
        { success: false, error: "Message is required" },
        { status: 400 }
      );
    }

    if (message.length > 2000) {
      return NextResponse.json(
        { success: false, error: "Message is too long" },
        { status: 400 }
      );
    }

    if (awb && !/^[A-Za-z0-9-]{5,40}$/.test(awb)) {
      return NextResponse.json(
        { success: false, error: "Invalid AWB format" },
        { status: 400 }
      );
    }

    // STOP always takes priority and is saved locally.
    if (isStopMessage(message)) {
      if (!awb) {
        return NextResponse.json(
          {
            success: false,
            error: "AWB is required to process opt-out"
          },
          { status: 400 }
        );
      }

      await addOptOut(awb);

      return NextResponse.json({
        success: true,
        demo: true,
        action: "opt_out",
        reply: "You have been opted out. We will not send further messages.",
        optedOut: true,
        messagingAllowed: false,
        tmsUpdated: false
      });
    }

    // Block every further message for an opted-out AWB.
    if (awb && (await isOptedOut(awb))) {
      return NextResponse.json({
        success: true,
        demo: true,
        blocked: true,
        action: "opt_out",
        reply: "",
        optedOut: true,
        messagingAllowed: false,
        tmsUpdated: false
      });
    }

    const result = getAgentReply(message, language, reason);

    return NextResponse.json({
      success: true,
      demo: true,
      ...result,
      optedOut: false,
      messagingAllowed: true,
      messagingGuardChecked: Boolean(awb),
      tmsUpdated: false
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Invalid request" },
      { status: 400 }
    );
  }
}
