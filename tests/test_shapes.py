import os
import shutil
import subprocess
import unittest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


@unittest.skipUnless(shutil.which("node"), "node is not installed")
class ShapeCoverageTests(unittest.TestCase):
    def test_every_type_resolves_to_a_shape(self):
        r = subprocess.run(["node", os.path.join(ROOT, "tools", "check_shapes.js")], capture_output=True, text=True, timeout=60)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)
        self.assertIn("types in table: 2788", r.stdout)
