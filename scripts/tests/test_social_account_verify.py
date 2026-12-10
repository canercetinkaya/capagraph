import unittest
from scripts.social_account_verify import check, read_only
from scripts.social_x_publisher import Halt

class VerifyOnly(unittest.TestCase):
    def test_x_cost_and_account_guards(self):
        env = {"X_VERIFY_ACCOUNT_ID":"1234","X_VERIFY_ACCESS_TOKEN":"token"}
        with self.assertRaises(Halt):
            check("x",env,lambda *_a,**_k:self.fail("unapproved X request"))
        env["ALLOW_X_VERIFY_PAID_READ"]="true"
        hit=[]
        def api(method, url, **kw):
            hit.append((method,url))
            return 200, {"data":{"id":"1234","username":"capagraph"}}
        self.assertIn("not tested",check("x",env,api))
        self.assertEqual(hit,[("GET","https://api.x.com/2/users/me")])

    def test_write_transport_refused(self):
        with self.assertRaises(Halt):
            read_only(lambda *_:self.fail())("POST","https://example.com")

    def test_linkedin_company_acl_only(self):
        def api(method, path, cfg):
            self.assertEqual(method,"GET")
            self.assertTrue(path.startswith("/rest/organizationAcls?"))
            return 200, {"elements":[{"organization":cfg.urn,"role":"CONTENT_ADMINISTRATOR","state":"APPROVED"}]}, {}
        self.assertIn("role verified",check("linkedin",{"LINKEDIN_ACCESS_TOKEN":"t","LINKEDIN_ORGANIZATION_ID":"1234","LINKEDIN_VERSION":"202612"},li=api))

    def test_instagram_read_only_and_wrong_account(self):
        env={"INSTAGRAM_ACCOUNT_ID":"1234","INSTAGRAM_API_VERSION":"v27.0","INSTAGRAM_ACCESS_TOKEN":"t"}
        calls=[]
        def api(m,u,**kw):
            calls.append((m,u))
            return 200, {"data":[{"user_id":"1234","username":"capagraph","account_type":"BUSINESS"}]}
        self.assertIn("identity verified",check("instagram",env,api))
        self.assertEqual(len(calls),1)
        self.assertEqual(calls[0][0],"GET")
        with self.assertRaises(Halt):
            check("instagram",env,lambda *_a,**_k:(200,{"user_id":"1234","username":"wrong","account_type":"BUSINESS"}))
