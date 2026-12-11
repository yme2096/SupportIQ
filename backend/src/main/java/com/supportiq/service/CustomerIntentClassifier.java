package com.supportiq.service;

import org.springframework.stereotype.Component;
import java.text.Normalizer;
import java.util.Locale;
import java.util.regex.Pattern;

/** Deterministic first-pass routing so social turns never enter company-document retrieval. */
@Component
public class CustomerIntentClassifier {
    public enum Intent {
        GREETING, FAREWELL, GRATITUDE, GENERAL_CONVERSATION, ASSISTANCE_REQUEST,
        POLICY_QUESTION, PRODUCT_SERVICE_QUESTION, ORDER_TRACKING, CANCELLATION_REQUEST,
        REFUND_REQUEST, COMPLAINT, CLARIFICATION_REQUEST, FOLLOW_UP,
        HUMAN_AGENT_REQUEST, DISSATISFACTION, UNSUPPORTED
    }
    private static final Pattern MARKS=Pattern.compile("\\p{M}+");
    private static final Pattern GREETING=Pattern.compile("^(?:(?:hi+|hello+|hey+|hiya|yo|good\\s+(?:morning|afternoon|evening)|howdy)(?:\\s+there)?)(?:\\s*,?\\s*(?:how are you|how is it going|hope you are well))?$",Pattern.CASE_INSENSITIVE);
    private static final Pattern FAREWELL=Pattern.compile("^(?:bye+|goodbye|good\\s+bye|see you(?: later)?|talk to you later|take care|have a good (?:day|evening))$",Pattern.CASE_INSENSITIVE);
    private static final Pattern GRATITUDE=Pattern.compile("^(?:thanks?|thank you|thank you so much|many thanks|thx|tnx|thanx|ty|tyvm|i appreciate it|much appreciated)(?:\\s+(?:so much|a lot))?$",Pattern.CASE_INSENSITIVE);
    private static final Pattern CLARIFICATION=Pattern.compile("\\b(?:what do you mean|can you explain|please explain|could you clarify|i do not understand|i don't understand|say that again|repeat that)\\b");
    private static final Pattern FOLLOW_UP=Pattern.compile("^(?:(?:and )?(?:what|how|when|where|why) about (?:that|it|this|those|them)|(?:what|how|why|when|where) if (?:that|it|this|those)|how long does (?:that|it) take|does that apply|is that right|and then|what next|why is that)\\b|\\b(?:that|it|those|they)\\s+(?:too|also|then)\\b");
    private static final Pattern HUMAN=Pattern.compile("^(?:agent|human|representative|real person)$|\\b(?:human agent|live agent|real person|speak to (?:a )?(?:person|human|agent)|talk to (?:a )?(?:person|human|agent)|connect me to (?:a )?(?:person|human|agent)|transfer me|representative|customer service agent|support agent)\\b");
    private static final Pattern DISSATISFACTION=Pattern.compile("\\b(?:wrong answer|incorrect answer|not correct|that is incorrect|that's incorrect|not helpful|unhelpful|useless|did(?: not|n't) help|not what i asked|not happy|still not (?:solved|helpful)|does not solve|doesn't solve|frustrated|angry|unacceptable|fed up|disappointed with (?:this|your answer|the answer))\\b");
    private static final Pattern COMPLAINT=Pattern.compile("\\b(?:complaint|complain|damaged|broken|defective|wrong item|missing item|item never arrived|package never arrived|charged twice|overcharged|late delivery|poor service|bad service)\\b");
    private static final Pattern REFUND=Pattern.compile("\\b(?:refund|money back|reimburse(?:ment|d)?)\\b");
    private static final Pattern CANCEL_POLICY=Pattern.compile("\\b(?:cancellation|cancelation)\\s+polic(?:y|ies)\\b|\\bhow (?:do|can) i cancel\\b");
    private static final Pattern CANCELLATION=Pattern.compile("\\b(?:cancel|cancellation|cancelation)\\b");
    private static final Pattern ORDER=Pattern.compile("\\b(?:where(?:'s|s| is) (?:my )?(?:order|package)|track(?:ing)? (?:my )?(?:order|package)|order (?:status|tracking|shipped|delivery)|(?:delivery|shipping) status|my (?:order|package) (?:is )?(?:late|missing|not arrived)|shipment status)\\b");
    private static final Pattern POLICY=Pattern.compile("\\b(?:polic(?:y|ies)|returns?|exchanges?|warrant(?:y|ies)|shipping|delivery time|business hours|opening hours|privacy|terms|payment methods|eligible|eligibility)\\b");
    private static final Pattern SHIPPING_TIMING=Pattern.compile("\\b(?:how long|how many (?:business )?days?)\\b.*\\b(?:ship(?:s|ped|ping)?|dispatch(?:ed)?|shipping)\\b|\\b(?:ship(?:ping)? (?:time|times|policy)|dispatch time|orders? ship within)\\b");
    private static final Pattern REFUND_POLICY=Pattern.compile("\\brefund\\b.*\\b(?:policy|policies|process|time|days|eligible|eligibility|terms|rules|long|take|work)\\b");
    private static final Pattern PRODUCT=Pattern.compile("\\b(?:product|products|service|services|feature|features|compatible|compatibility|available|availability|price|pricing|cost|subscription|plan|plans|account|login|password|sign in|sign-in|website|store)\\b");
    private static final Pattern UNRELATED=Pattern.compile("\\b(?:weather|politics|president|election|joke|recipe|football score|stock price|write code|debug my|homework|math problem)\\b");
    private static final Pattern ASSISTANCE=Pattern.compile("\\b(?:help|assist|support|having (?:an? )?(?:issue|problem)|something is wrong|can someone help)\\b");
    private static final Pattern VAGUE_HELP=Pattern.compile("^(?:help|help me|i need help|can you help(?: me)?|could you help(?: me)?|i have a question|i need assistance|i have an? (?:issue|problem)|something is wrong|support(?: please)?)[.!?]*$");

    public Intent classify(String message,boolean hasConversationContext) {
        String text=normalize(message);
        if(text.isBlank()) return Intent.ASSISTANCE_REQUEST;
        if(HUMAN.matcher(text).find()) return Intent.HUMAN_AGENT_REQUEST;
        if(DISSATISFACTION.matcher(text).find()) return Intent.DISSATISFACTION;
        if(COMPLAINT.matcher(text).find()) return Intent.COMPLAINT;
        if(FOLLOW_UP.matcher(text).find()) return hasConversationContext?Intent.FOLLOW_UP:Intent.CLARIFICATION_REQUEST;
        if(CANCEL_POLICY.matcher(text).find()) return Intent.POLICY_QUESTION;
        if(REFUND_POLICY.matcher(text).find()) return Intent.POLICY_QUESTION;
        if(SHIPPING_TIMING.matcher(text).find()) return Intent.POLICY_QUESTION;
        if(CANCELLATION.matcher(text).find()) return Intent.CANCELLATION_REQUEST;
        if(REFUND.matcher(text).find()&&!text.matches(".*\\b(?:refund|return)\\s+(?:policy|policies)\\b.*")) return Intent.REFUND_REQUEST;
        if(ORDER.matcher(text).find()) return Intent.ORDER_TRACKING;
        if(POLICY.matcher(text).find()) return Intent.POLICY_QUESTION;
        if(PRODUCT.matcher(text).find()) return Intent.PRODUCT_SERVICE_QUESTION;
        String social=stripPunctuation(text);
        if(GREETING.matcher(social).matches()) return Intent.GREETING;
        if(FAREWELL.matcher(social).matches()) return Intent.FAREWELL;
        if(GRATITUDE.matcher(social).matches()) return Intent.GRATITUDE;
        if(isGeneralConversation(social)) return Intent.GENERAL_CONVERSATION;
        if(CLARIFICATION.matcher(text).find()) return hasConversationContext?Intent.FOLLOW_UP:Intent.CLARIFICATION_REQUEST;
        if(VAGUE_HELP.matcher(social).matches()||ASSISTANCE.matcher(text).find()) return Intent.ASSISTANCE_REQUEST;
        if(UNRELATED.matcher(text).find()) return Intent.UNSUPPORTED;
        if(text.matches(".*\\b(?:what|how|when|where|which|who|is|are|do|does|can|could|will)\\b.*")
                &&text.matches(".*\\b(?:your|company|business|support|store|service|product|order|account|refund|return|delivery|shipping|plan|price|website)\\b.*"))
            return Intent.PRODUCT_SERVICE_QUESTION;
        return Intent.UNSUPPORTED;
    }
    public String normalize(String message) {
        String text=Normalizer.normalize(message==null?"":message,Normalizer.Form.NFKD);
        text=MARKS.matcher(text).replaceAll("").toLowerCase(Locale.ROOT).trim();
        return text.replaceAll("\\b(?:helo|helllo|heallo)\\b","hello").replaceAll("\\b(?:thx|tnx|thanx|thnks)\\b","thanks")
                .replaceAll("\\b(?:pls|plz)\\b","please").replaceAll("\\bgoodmorning\\b","good morning")
                .replaceAll("\\bgoodafternoon\\b","good afternoon").replaceAll("\\bgoodevening\\b","good evening").replaceAll("\\s+"," ");
    }
    private String stripPunctuation(String text){return text.replaceAll("^[\\p{Punct}\\s]+|[\\p{Punct}\\s]+$","").replaceAll("\\s+"," ").trim();}
    private boolean isGeneralConversation(String text){return text.matches("(?:how are you|how are you doing|how is it going|what's up|what is up|i'?m good|i am good|i'?m fine|i am fine|doing well|i'?m doing well|just checking in|nice to meet you|okay|ok|alright|got it)");}
}
