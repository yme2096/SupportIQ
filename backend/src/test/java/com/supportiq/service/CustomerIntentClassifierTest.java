package com.supportiq.service;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;

class CustomerIntentClassifierTest {
    private final CustomerIntentClassifier classifier=new CustomerIntentClassifier();

    @Test
    void handlesGreetingVariationsAndCommonMisspellings() {
        assertEquals(CustomerIntentClassifier.Intent.GREETING,classifier.classify("Hi!!!",false));
        assertEquals(CustomerIntentClassifier.Intent.GREETING,classifier.classify("HELLO there.",false));
        assertEquals(CustomerIntentClassifier.Intent.GREETING,classifier.classify("Helo",false));
        assertEquals(CustomerIntentClassifier.Intent.GREETING,classifier.classify("goodmorning",false));
    }

    @Test
    void handlesGratitudeFarewellAndSocialConversation() {
        assertEquals(CustomerIntentClassifier.Intent.GRATITUDE,classifier.classify("Thx!",false));
        assertEquals(CustomerIntentClassifier.Intent.GRATITUDE,classifier.classify("Thank you so much.",false));
        assertEquals(CustomerIntentClassifier.Intent.FAREWELL,classifier.classify("Goodbye!",false));
        assertEquals(CustomerIntentClassifier.Intent.GENERAL_CONVERSATION,classifier.classify("How are you?",false));
    }

    @Test
    void asksForDetailsForVagueHelpAndAmbiguity() {
        assertEquals(CustomerIntentClassifier.Intent.ASSISTANCE_REQUEST,classifier.classify("Can you help me?",false));
        assertEquals(CustomerIntentClassifier.Intent.CLARIFICATION_REQUEST,classifier.classify("What do you mean?",false));
        assertEquals(CustomerIntentClassifier.Intent.FOLLOW_UP,classifier.classify("What about that?",true));
        assertEquals(CustomerIntentClassifier.Intent.FOLLOW_UP,classifier.classify("Does that apply to my refund?",true));
        assertEquals(CustomerIntentClassifier.Intent.CLARIFICATION_REQUEST,classifier.classify("Does that apply to my refund?",false));
    }

    @Test
    void routesCompanyKnowledgeQuestionsAndSensitiveRequestsSeparately() {
        assertEquals(CustomerIntentClassifier.Intent.POLICY_QUESTION,classifier.classify("How long does a refund take?",false));
        assertEquals(CustomerIntentClassifier.Intent.POLICY_QUESTION,classifier.classify("What is your return policy?",false));
        assertEquals(CustomerIntentClassifier.Intent.POLICY_QUESTION,classifier.classify("How long do orders take to ship?",false));
        assertEquals(CustomerIntentClassifier.Intent.PRODUCT_SERVICE_QUESTION,classifier.classify("Is your product waterproof?",false));
        assertEquals(CustomerIntentClassifier.Intent.ORDER_TRACKING,classifier.classify("Where is my order?",false));
        assertEquals(CustomerIntentClassifier.Intent.REFUND_REQUEST,classifier.classify("Where is my refund?",false));
        assertEquals(CustomerIntentClassifier.Intent.CANCELLATION_REQUEST,classifier.classify("Cancel my order.",false));
    }

    @Test
    void recognizesHandoffComplaintsAndDissatisfaction() {
        assertEquals(CustomerIntentClassifier.Intent.HUMAN_AGENT_REQUEST,classifier.classify("Please connect me to a real person.",false));
        assertEquals(CustomerIntentClassifier.Intent.HUMAN_AGENT_REQUEST,classifier.classify("Agent",false));
        assertEquals(CustomerIntentClassifier.Intent.DISSATISFACTION,classifier.classify("That answer is not helpful.",false));
        assertEquals(CustomerIntentClassifier.Intent.DISSATISFACTION,classifier.classify("That did not help.",false));
        assertEquals(CustomerIntentClassifier.Intent.COMPLAINT,classifier.classify("My item arrived damaged.",false));
    }

    @Test
    void keepsUnrelatedTopicsOutOfKnowledgeRetrieval() {
        assertEquals(CustomerIntentClassifier.Intent.UNSUPPORTED,classifier.classify("What is the weather today?",false));
    }
}
