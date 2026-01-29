#!/usr/bin/env python3
"""
Backend API Testing for Credit Consultation System
Tests all endpoints: auth, consultation, history, PDF download
"""

import requests
import sys
import json
from datetime import datetime
from typing import Dict, Any, Optional

class CreditSystemTester:
    def __init__(self, base_url="https://creditscan-3.preview.emergentagent.com"):
        self.base_url = base_url
        self.api_url = f"{base_url}/api"
        self.token = None
        self.user_data = None
        self.tests_run = 0
        self.tests_passed = 0
        self.consultation_id = None
        
        # Test data
        self.test_timestamp = datetime.now().strftime('%H%M%S')
        self.test_user = {
            "email": f"test_user_{self.test_timestamp}@example.com",
            "password": "TestPass123!",
            "name": f"Test User {self.test_timestamp}",
            "company": "Test Company Ltd"
        }

    def log_test(self, name: str, success: bool, details: str = ""):
        """Log test result"""
        self.tests_run += 1
        if success:
            self.tests_passed += 1
            print(f"✅ {name} - PASSED {details}")
        else:
            print(f"❌ {name} - FAILED {details}")
        return success

    def make_request(self, method: str, endpoint: str, data: Optional[Dict] = None, 
                    expected_status: int = 200, auth_required: bool = False) -> tuple[bool, Dict]:
        """Make HTTP request and validate response"""
        url = f"{self.api_url}/{endpoint}"
        headers = {'Content-Type': 'application/json'}
        
        if auth_required and self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=30)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=30)
            else:
                return False, {"error": f"Unsupported method: {method}"}

            success = response.status_code == expected_status
            
            if success:
                try:
                    return True, response.json()
                except:
                    return True, {"status": "success", "content_type": response.headers.get('content-type')}
            else:
                try:
                    error_data = response.json()
                except:
                    error_data = {"error": response.text}
                return False, {
                    "status_code": response.status_code, 
                    "expected": expected_status,
                    "error": error_data
                }
                
        except requests.exceptions.RequestException as e:
            return False, {"error": f"Request failed: {str(e)}"}

    def test_user_registration(self) -> bool:
        """Test user registration endpoint"""
        success, response = self.make_request(
            "POST", "auth/register", 
            data=self.test_user,
            expected_status=200
        )
        
        if success and 'token' in response and 'user' in response:
            self.token = response['token']
            self.user_data = response['user']
            return self.log_test("User Registration", True, f"- User ID: {self.user_data.get('id')}")
        else:
            return self.log_test("User Registration", False, f"- {response}")

    def test_user_login(self) -> bool:
        """Test user login endpoint"""
        login_data = {
            "email": self.test_user["email"],
            "password": self.test_user["password"]
        }
        
        success, response = self.make_request(
            "POST", "auth/login",
            data=login_data,
            expected_status=200
        )
        
        if success and 'token' in response and 'user' in response:
            # Update token in case it's different
            self.token = response['token']
            return self.log_test("User Login", True, f"- Token received")
        else:
            return self.log_test("User Login", False, f"- {response}")

    def test_get_user_profile(self) -> bool:
        """Test get current user profile"""
        success, response = self.make_request(
            "GET", "auth/me",
            auth_required=True,
            expected_status=200
        )
        
        if success and 'email' in response:
            return self.log_test("Get User Profile", True, f"- Email: {response.get('email')}")
        else:
            return self.log_test("Get User Profile", False, f"- {response}")

    def test_cpf_consultation(self) -> bool:
        """Test CPF consultation endpoint"""
        cpf_data = {
            "document": "12345678901",
            "document_type": "CPF"
        }
        
        success, response = self.make_request(
            "POST", "consult",
            data=cpf_data,
            auth_required=True,
            expected_status=200
        )
        
        if success and 'id' in response and 'result' in response:
            self.consultation_id = response['id']
            result = response['result']
            
            # Validate CPF consultation structure
            required_fields = ['serasa', 'spc', 'equifax', 'quod', 'recent_queries']
            missing_fields = [field for field in required_fields if field not in result]
            
            if not missing_fields:
                return self.log_test("CPF Consultation", True, f"- ID: {self.consultation_id}")
            else:
                return self.log_test("CPF Consultation", False, f"- Missing fields: {missing_fields}")
        else:
            return self.log_test("CPF Consultation", False, f"- {response}")

    def test_cnpj_consultation(self) -> bool:
        """Test CNPJ consultation endpoint with real ReceitaWS integration"""
        # Using a known valid CNPJ for testing (Magazine Luiza)
        cnpj_data = {
            "document": "47960950000121",
            "document_type": "CNPJ"
        }
        
        success, response = self.make_request(
            "POST", "consult",
            data=cnpj_data,
            auth_required=True,
            expected_status=200
        )
        
        if success and 'id' in response and 'result' in response:
            result = response['result']
            
            # Validate CNPJ consultation structure (should include cadastral data)
            required_fields = ['serasa', 'spc', 'equifax', 'quod', 'recent_queries']
            missing_fields = [field for field in required_fields if field not in result]
            
            # Check if cadastral data is present for CNPJ
            has_cadastral = 'dados_cadastrais' in result
            
            if not missing_fields:
                return self.log_test("CNPJ Consultation", True, 
                                   f"- Cadastral data: {'Yes' if has_cadastral else 'No'}")
            else:
                return self.log_test("CNPJ Consultation", False, f"- Missing fields: {missing_fields}")
        else:
            return self.log_test("CNPJ Consultation", False, f"- {response}")

    def test_get_consultation_history(self) -> bool:
        """Test consultation history endpoint"""
        success, response = self.make_request(
            "GET", "history",
            auth_required=True,
            expected_status=200
        )
        
        if success and isinstance(response, list):
            consultation_count = len(response)
            return self.log_test("Get History", True, f"- {consultation_count} consultations found")
        else:
            return self.log_test("Get History", False, f"- {response}")

    def test_get_specific_consultation(self) -> bool:
        """Test getting a specific consultation by ID"""
        if not self.consultation_id:
            return self.log_test("Get Specific Consultation", False, "- No consultation ID available")
        
        success, response = self.make_request(
            "GET", f"consultation/{self.consultation_id}",
            auth_required=True,
            expected_status=200
        )
        
        if success and 'id' in response and response['id'] == self.consultation_id:
            return self.log_test("Get Specific Consultation", True, f"- ID: {self.consultation_id}")
        else:
            return self.log_test("Get Specific Consultation", False, f"- {response}")

    def test_pdf_download(self) -> bool:
        """Test PDF download endpoint"""
        if not self.consultation_id:
            return self.log_test("PDF Download", False, "- No consultation ID available")
        
        try:
            url = f"{self.api_url}/download-pdf/{self.consultation_id}"
            headers = {'Authorization': f'Bearer {self.token}'}
            
            response = requests.get(url, headers=headers, timeout=30)
            
            if response.status_code == 200:
                content_type = response.headers.get('content-type', '')
                content_length = len(response.content)
                
                if 'application/pdf' in content_type and content_length > 1000:
                    return self.log_test("PDF Download", True, f"- Size: {content_length} bytes")
                else:
                    return self.log_test("PDF Download", False, 
                                       f"- Invalid PDF: {content_type}, {content_length} bytes")
            else:
                return self.log_test("PDF Download", False, f"- Status: {response.status_code}")
                
        except Exception as e:
            return self.log_test("PDF Download", False, f"- Error: {str(e)}")

    def test_invalid_auth(self) -> bool:
        """Test endpoints with invalid authentication"""
        # Save current token
        original_token = self.token
        self.token = "invalid_token_12345"
        
        success, response = self.make_request(
            "GET", "auth/me",
            auth_required=True,
            expected_status=401
        )
        
        # Restore original token
        self.token = original_token
        
        if success:
            return self.log_test("Invalid Auth Handling", True, "- 401 returned correctly")
        else:
            return self.log_test("Invalid Auth Handling", False, f"- {response}")

    def run_all_tests(self) -> int:
        """Run all backend tests"""
        print("🚀 Starting Credit System Backend API Tests")
        print(f"📍 Testing endpoint: {self.base_url}")
        print("=" * 60)
        
        # Authentication tests
        print("\n📋 Authentication Tests:")
        self.test_user_registration()
        self.test_user_login()
        self.test_get_user_profile()
        self.test_invalid_auth()
        
        # Consultation tests
        print("\n📋 Consultation Tests:")
        self.test_cpf_consultation()
        self.test_cnpj_consultation()
        
        # History and retrieval tests
        print("\n📋 History & Retrieval Tests:")
        self.test_get_consultation_history()
        self.test_get_specific_consultation()
        self.test_pdf_download()
        
        # Summary
        print("\n" + "=" * 60)
        print(f"📊 Test Results: {self.tests_passed}/{self.tests_run} passed")
        
        if self.tests_passed == self.tests_run:
            print("🎉 All tests passed!")
            return 0
        else:
            print(f"⚠️  {self.tests_run - self.tests_passed} tests failed")
            return 1

def main():
    """Main test execution"""
    tester = CreditSystemTester()
    return tester.run_all_tests()

if __name__ == "__main__":
    sys.exit(main())