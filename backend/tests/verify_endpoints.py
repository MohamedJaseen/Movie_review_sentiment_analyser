import json
import urllib.request
import urllib.error

API_URL = "http://127.0.0.1:8000"

def make_request(url: str, method: str = "GET", data: dict = None, headers: dict = None) -> dict:
    if headers is None:
        headers = {}
    
    req_data = None
    if data is not None:
        if headers.get("Content-Type") == "application/x-www-form-urlencoded":
            req_data = urllib.parse.urlencode(data).encode("utf-8")
        else:
            headers["Content-Type"] = "application/json"
            req_data = json.dumps(data).encode("utf-8")
            
    req = urllib.request.Request(f"{API_URL}{url}", data=req_data, headers=headers, method=method)
    
    try:
        with urllib.request.urlopen(req) as response:
            return json.loads(response.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        error_body = e.read().decode("utf-8")
        print(f"HTTP Error {e.code} for {method} {url}: {error_body}")
        raise e

def test_flow():
    print("1. Registering user 'testuser'...")
    try:
        reg_res = make_request("/api/auth/register", "POST", {
            "username": "testuser",
            "email": "testuser@example.com",
            "password": "testpassword123"
        })
        print(f"Registration Successful: User ID = {reg_res['id']}, Role = {reg_res['role']}")
    except urllib.error.HTTPError as e:
        if e.code == 400:
            print("User already registered, proceeding to login...")
        else:
            raise e

    print("\n2. Logging in to retrieve JWT access token...")
    login_res = make_request(
        "/api/auth/login", 
        "POST", 
        {"username": "testuser", "password": "testpassword123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    token = login_res["access_token"]
    print(f"Login Successful! Token retrieved. Role = {login_res['role']}")

    auth_headers = {"Authorization": f"Bearer {token}"}

    print("\n3. Testing Single Review Prediction (Positive Sentiment)...")
    pred_res = make_request(
        "/api/predictions/predict",
        "POST",
        {"review_text": "This movie was absolutely amazing! I loved the acting and the plot was so creative. 10/10."},
        headers=auth_headers
    )
    pred_id = pred_res["prediction"]["id"]
    sentiment = pred_res["prediction"]["sentiment"]
    confidence = pred_res["prediction"]["confidence"]
    rating = pred_res["prediction"]["rating_prediction"]
    reason = pred_res["explanation"]["reason"]
    
    print(f"Prediction Result: Sentiment = {sentiment}, Confidence = {confidence*100:.2f}%, Star Rating = {rating} Stars")
    print(f"XAI Reason: {reason}")
    print(f"Toxicity: {pred_res['prediction']['toxicity_score']*100:.1f}%, Spam: {pred_res['prediction']['spam_flag']}, Emotion: {pred_res['prediction']['emotion']}")

    print("\n4. Submitting Correctness Feedback loop...")
    feedback_res = make_request(
        "/api/feedback/",
        "POST",
        {
            "prediction_id": pred_id,
            "corrected_sentiment": "Positive",
            "comments": "Accurate prediction."
        },
        headers=auth_headers
    )
    print(f"Feedback Logged Successfully: Feedback ID = {feedback_res['id']}, Original = {feedback_res['original_sentiment']}, Corrected = {feedback_res['corrected_sentiment']}")

    print("\n5. Fetching Dashboard Analytics Overview...")
    # Login as admin to view dashboard overview
    admin_login_res = make_request(
        "/api/auth/login", 
        "POST", 
        {"username": "admin", "password": "admin123"},
        headers={"Content-Type": "application/x-www-form-urlencoded"}
    )
    admin_token = admin_login_res["access_token"]
    admin_headers = {"Authorization": f"Bearer {admin_token}"}
    
    dash_res = make_request("/api/dashboard/overview", "GET", headers=admin_headers)
    print(f"Dashboard Stats: Total Predictions = {dash_res['kpis']['total_predictions']}, Positive Count = {dash_res['kpis']['positive_reviews']}, Average Confidence = {dash_res['kpis']['average_confidence']*100:.2f}%")
    print("Recent Activities:")
    for act in dash_res["recent_activities"][:3]:
        print(f" - {act['time']} | {act['username']} | {act['action']}")

    print("\n6. Testing AI Chat Assistant query...")
    assistant_res = make_request(
        "/api/assistant/query",
        "POST",
        {"message": "Why is my last review negative?"},
        headers=auth_headers
    )
    print("Assistant Response:")
    print(assistant_res["response"])

    print("\nALL API FLOWS TESTED SUCCESSFULLY!")

if __name__ == "__main__":
    import urllib.parse
    test_flow()
