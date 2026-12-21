"""Run with python -m unittest discover -s tools/voice-lab -p test_ash_profiles.py"""
import json
import unittest
from pathlib import Path
from unittest.mock import patch

import ash_profiles as ash


class AshCasting(unittest.TestCase):
    young = ("young_ash", "scene", "pv.lifeline.youngash")
    mature = ("mature_ash", "recollection", "ash.everyone.ending")

    def setUp(self):
        # Ordinary main checkouts do not contain the hydrated draft audio.
        self.files = patch.object(Path, "read_bytes", return_value=b"sample")
        self.files.start()
        self.addCleanup(self.files.stop)
        fixtures = {k: dict(v, sha256=ash.hashlib.sha256(b"sample").hexdigest())
                    for k, v in ash.CAST["sources"].items()}
        self.sources = patch.dict(ash.CAST, sources=fixtures)
        self.sources.start()
        self.addCleanup(self.sources.stop)

    def test_handoff_and_mission(self):
        pv = json.loads((ash.ROOT / "docs/briefs/campaign-pv-voice-handoff.json").read_text())
        roles = {t["id"]: t["role"] for a in pv["acts"] for t in a["tracks"]}
        mission = json.loads((ash.ROOT / "public/comms/lifeline/manifest.json").read_text())
        for track in mission["tracks"]:
            if track["speaker"] == "Ash":
                roles[track["id"]] = "young_ash"
        for name, spec in ash.CAST["profiles"].items():
            for key in spec["guides"]:
                ref = ash.resolve(name, spec["perspective"], key)
                self.assertTrue(ref["guide"]["path"].endswith(".mp3"))
                self.assertNotIn("radio", ref["guide"]["path"])
                if key in roles:
                    self.assertEqual(roles[key], name)
        self.assertEqual(roles["pv.lifeline.narrator.r23"], "mature_ash")
        self.assertEqual(roles["pv.lifeline.youngash"], "young_ash")

    def test_no_state_leaks_across_switches(self):
        one = ash.resolve(*self.young)
        old = ash.resolve(*self.mature)
        self.assertEqual((old["speaker"], old["baseWeight"], len(old["blend"])), ("B2", .68, 3))
        self.assertEqual((one["speaker"], one["baseWeight"], one["blend"]), ("R06-B", 1, []))
        one["guide"]["text"] = "changed"
        self.assertNotEqual(ash.resolve(*self.young)["guide"]["text"], "changed")

    def test_reject_wrong_inputs(self):
        for args in [("Ash", *self.young[1:]), ("pilot", *self.young[1:]),
                     ("young_ash", "recollection", self.young[2]),
                     ("mature_ash", "scene", self.mature[2]),
                     (*self.young[:2], self.mature[2]), (*self.mature[:2], self.young[2]),
                     (*self.mature[:2], "pv.lifeline.narrator"),
                     (*self.mature[:2], "pv.lifeline.act7.r23"),
                     (*self.young[:2], "pilot.launch-radio")]:
            with self.subTest(args=args), self.assertRaises(ValueError):
                ash.resolve(*args)

    def test_changed_reference(self):
        with patch.object(Path, "read_bytes", return_value=b"wrong"), self.assertRaises(ValueError):
            ash.resolve(*self.young)

    def test_publish(self):
        young = ash.resolve(*self.young)
        mature = ash.resolve(*self.mature)
        row = dict(id="response", voice="young_ash", ashReference=young, files={"clean":"new/y.mp3"})
        narrator = dict(id="intro", voice="mature_ash", ashReference=mature, files={"clean":"new/m.mp3"})
        rows = [row, narrator, dict(id="rose", voice="Rose", files={"clean":"new/r.mp3"}),
                dict(id="mix", voice="ALL", voiceLabel="Ash and Rose", files={"clean":"new/mix.mp3"}),
                dict(id="inherited", voice="Ash", files={"clean":"old/y.mp3"})]
        ash.check_new_rows("NEW", rows, rows)
        for bad in [dict(row, voice="mature_ash"), dict(row, ashReference=mature),
                    dict(row, ashReference=dict(young, speaker="B2")),
                    dict(row, ashReference=dict(young, guide=mature["guide"])),
                    dict(row, ashReference=None, voice="Ash"),
                    dict(row, ashReference=None, voice="B2", phase="narration")]:
            with self.assertRaises(ValueError):
                ash.check_new_rows("NEW", [bad], [bad])
        with self.assertRaises(ValueError):
            ash.check_new_rows("NEW", [row], [dict(row, voice="mature_ash")])
