import sys
import json
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
import torch

def generate_response(prompt):
    model_name = "facebook/blenderbot-400M-distill"
    tokenizer = AutoTokenizer.from_pretrained(model_name)
    model = AutoModelForSeq2SeqLM.from_pretrained(model_name)

    inputs = tokenizer(prompt, return_tensors="pt")
    res = model.generate(**inputs)
    response = tokenizer.decode(res[0], skip_special_tokens=True)
    return response

if __name__ == "__main__":
    if len(sys.argv) > 1:
        user_input = sys.argv[1]
        try:
            reply = generate_response(user_input)
            print(json.dumps({"reply": reply}))
        except Exception as e:
            print(json.dumps({"error": str(e)}))
    else:
        print(json.dumps({"error": "No input provided"}))
