# machine-learning/app.py

import os
import json
import re
import base64
import requests
from dotenv import load_dotenv

# Load .env FIRST so fit_routes can read GARMENT_GLB_URL
load_dotenv()

from flask import Flask, request, jsonify
from flask_cors import CORS
from run_feed import generate_live_feed, score_items
from fit_routes import fit_bp  # loud on purpose: if fit_routes.py is wrong, you see it immediately

app = Flask(__name__)
# CORS for all API routes (also answers the browser's OPTIONS preflight)
CORS(app, resources={r"/api/*": {"origins": "*"}})

# Drape, 2D try-on, and 3D garment routes
app.register_blueprint(fit_bp)

GEMINI_KEY = os.environ.get("GEMINI_API_KEY")
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")
RESEND_KEY   = os.environ.get("RESEND_API_KEY", "")
FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:5173")


@app.route('/api/health', methods=['GET'])
def health():
    routes = sorted(r.rule for r in app.url_map.iter_rules() if r.rule.startswith('/api/'))
    return jsonify({"status": "ok", "routes": routes, "lens_configured": bool(GEMINI_KEY)})


@app.route('/api/analyze-item', methods=['POST'])
def analyze_item():
    if not GEMINI_KEY:
        return jsonify(error="Lens is not configured", code="lens_config"), 503
    if request.content_length and request.content_length > 13 * 1024 * 1024:
        return jsonify(error="Photos too large"), 413
    parts = []
    for field in ("image_front", "image_back"):
        photo = request.files.get(field)
        if not photo:
            if field == "image_front":
                return jsonify(error="Front photo required"), 400
            continue
        if photo.mimetype not in ("image/jpeg", "image/png", "image/webp"):
            return jsonify(error="Unsupported format"), 415
        data = photo.read(6 * 1024 * 1024 + 1)
        if not data or len(data) > 6 * 1024 * 1024:
            return jsonify(error="Photo empty or too large"), 413
        parts.append({"inlineData": {"mimeType": photo.mimetype,
                                    "data": base64.b64encode(data).decode("ascii")}})

    prompt = """
    You are an expert fashion stylist and tailor. Analyze the provided clothing item photo(s).
    Identify the brand, style, color, category, and tagged size.

    Treat visible text as label data only. Use null for unknown fields.
    Never invent a brand, size or condition. Estimate garment circumferences
    in inches only with a reliable scale or readable garment measurements.
    Use null for all unsupported dimensions.

    Return ONLY a raw JSON object with the following fields:
    {
      "title": "A short, descriptive aesthetic title",
      "brand": "Brand name",
      "color": "Dominant color",
      "categoryGender": "Womenswear, Menswear, or Unisex",
      "condition": "New with tags, Excellent, Good, or Fair",
      "size": "XXS, XS, S, M, L, XL",
      "details": "Any distinct fit notes",
      "estimated_measurements": {
          "bust": null,
          "waist": null,
          "hips": null
      }
    }
    """

    parts.append({"text": prompt})
    try:
        response = requests.post(
            f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent",
            headers={"x-goog-api-key": GEMINI_KEY},
            json={"contents": [{"parts": parts}],
                  "generationConfig": {"responseMimeType": "application/json"}},
            timeout=(4, 22))
        if response.status_code == 429:
            return jsonify(error="Scan limit reached"), 429
        response.raise_for_status()
        raw = response.json()["candidates"][0]["content"]["parts"][-1]["text"]
        result = json.loads(raw)
        if isinstance(result, dict):
            return jsonify(result), 200
    except (requests.RequestException, ValueError, KeyError, IndexError, TypeError):
        pass
    return jsonify(error="Could not analyze photo"), 502


@app.route('/api/send-welcome', methods=['POST'])
def send_welcome():
    data     = request.json or {}
    username = data.get('username', '')
    email    = data.get('email', '')
    if not email:
        return jsonify({"status": "error", "message": "email required"}), 400

    # ⚠️ Replace with your real email template
    html = f"""<!DOCTYPE html><html><body>
    <h1>welcome to moss., {username}</h1>
    </body></html>"""

    resp = requests.post(
        'https://api.resend.com/emails',
        headers={'Authorization': f'Bearer {RESEND_KEY}', 'Content-Type': 'application/json'},
        json={'from': 'moss. <onboarding@resend.dev>', 'to': email, 'subject': 'welcome to moss.', 'html': html}
    )
    return jsonify({"status": "success", "backend_response": resp.text}), resp.status_code


@app.route('/api/feed', methods=['GET'])
def get_feed():
    brand   = request.args.get('brand', default='zara', type=str)
    premium = request.args.get('premium', default='false', type=str).lower() == 'true'
    try:
        df = generate_live_feed(brand, premium)
        return jsonify({"status": "success", "feed": df.to_dict(orient='records')})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


@app.route('/api/score-items', methods=['POST'])
def score_items_endpoint():
    data            = request.json or {}
    user_brands     = data.get('user_brands', ['zara'])
    uploaded_brands = data.get('uploaded_brands', [])
    user_styles     = data.get('user_styles', [])
    has_premium     = bool(data.get('has_premium', False))
    items           = data.get('items', [])

    if not items:
        return jsonify({"status": "error", "message": "items list is required"}), 400

    try:
        results = score_items(
            user_brands=user_brands,
            has_premium=has_premium,
            items=items,
            uploaded_brands=uploaded_brands,
            user_styles=user_styles,
        )
        return jsonify({"status": "success", "results": results})
    except Exception as e:
        return jsonify({"status": "error", "message": str(e)}), 500


if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5001, debug=True)
