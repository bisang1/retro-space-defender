import { GoogleGenAI } from "@google/genai";

const getClient = () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
        console.warn("API_KEY is missing. AI features will be disabled.");
        return null;
    }
    return new GoogleGenAI({ apiKey });
};

export const generateGameOverMessage = async (score: number): Promise<string> => {
    const ai = getClient();
    if (!ai) return "GAME OVER. INSERT COIN.";

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `당신은 1985년식 레트로 아케이드 게임기의 냉소적인 AI입니다. 
            플레이어가 게임에서 패배했습니다. 최종 점수는 ${score}점입니다.
            플레이어에게 전할 짧고 강렬한 '게임 오버' 메시지를 한국어로 한 문장만 작성하세요. 
            말투는 딱딱한 기계어 같거나 8비트 감성을 담아주세요. (예: "시스템 과부하. 실력이 부족합니다.")`,
        });
        return response.text || "SYSTEM ERROR.";
    } catch (error) {
        console.error("AI generation error:", error);
        return "CONNECTION LOST. GAME OVER.";
    }
};
