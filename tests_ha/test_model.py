"""The same cases as the Home app's tests (test/run.mjs), so both give the same answers."""
from custom_components.home_heizung import model as M


def test_default_rate_until_learned():
    assert M.warm_model([]).rate() == 1.5
    assert M.warm_model([], []).rate(-5) == 1.5


def _warm_rows():
    rows, out = [], []
    base = 1_800_000_000
    for i in range(20):
        at = base + i * 4 * 3600
        o = -6 + i * 0.95
        r = 0.6 + 0.05 * o + 0.6
        out.append((at - 600, o))
        rows += [(at, 18.0, True), (at + 1800, 18 + r / 2, True), (at + 3600, 18 + r, False)]
    return rows, out


def test_warm_rate_follows_outside_temperature():
    rows, out = _warm_rows()
    m = M.warm_model(rows, out)
    cold, mild, med = m.rate(-5), m.rate(10), m.rate()
    assert cold < med < mild
    assert abs(cold - 0.95) < 0.1


def test_warm_rate_without_outside_is_the_median():
    rows, _ = _warm_rows()
    m = M.warm_model(rows)
    assert m.a is None and 0.8 < m.rate(-5) < 1.7


def test_loss_k_and_insulation():
    rows, out = [], []
    base = 1_800_000_000
    for i in range(8):  # one hour without heating, 20 -> 19.2 with 0 outside: k = 0.8 / 20 = 0.04
        at = base + i * 6 * 3600
        out.append((at - 600, 0.0))
        rows += [(at, 20.0, False), (at + 3600, 19.2, False), (at + 3700, 19.2, True)]
    k = M.loss_k(rows, out)
    assert k == 0.04
    assert M.insulation(k) == "mid"
    assert M.insulation(0.02) == "good" and M.insulation(0.1) == "poor" and M.insulation(None) is None
    assert M.loss_k(rows[:6], out) is None  # needs 6 cool-downs


def test_open_window_is_not_the_walls():
    rows, out = [], []
    for i in range(8):
        at = 1_800_000_000 + i * 6 * 3600
        out.append((at, 0.0))
        rows += [(at, 20.0, False), (at + 3600, 10.0, False)]
    assert M.loss_k(rows, out) is None


def test_preheat_before_comfort():
    # plan jumps from 18 to 22 in 30 min, room at 20.6 with 1.5 deg/h -> lead 56 min -> preheat now
    plan = M.Plan(start=420, end=1320, comfort=22, eco=18)
    assert M.wanted(plan, 390, 20.6, None, M.WarmModel(1.5), None) == (22, "early")
    assert M.wanted(plan, 300, 20.6, None, M.WarmModel(1.5), None) == (18, "plan")
    assert M.wanted(plan, 390, 20.6, None, M.WarmModel(1.5), None, early_start=False) == (18, "plan")


def test_preheat_starts_earlier_when_cold_outside():
    rows, out = _warm_rows()
    m = M.warm_model(rows, out)
    plan = M.Plan(start=420, end=1320, comfort=22, eco=18)
    cold = next(mm for mm in range(0, 420) if M.wanted(plan, mm, 19, -5, m, None)[1] == "early")
    mild = next(mm for mm in range(0, 420) if M.wanted(plan, mm, 19, 10, m, None)[1] == "early")
    assert cold < mild


def test_early_switch_off():
    # k = 0.05/h, inside 20.6, outside 0.6 -> 1 K/h -> a 0.5 K dip allows 30 min
    plan = M.Plan(start=420, end=1320, comfort=21, eco=17)
    m = M.WarmModel(1.5)
    assert M.wanted(plan, 1300, 20.6, 0.6, m, 0.05) == (21, "plan")  # off by default
    assert M.wanted(plan, 1300, 20.6, 0.6, m, 0.05, early_off=True) == (17, "coast")
    assert M.wanted(plan, 1300, 20.6, 0.6, m, 0.05, early_off=True, dip=0.3) == (21, "plan")  # 18 min only
    assert M.wanted(plan, 1300, 20.6, 19, m, 0.05, early_off=True) == (21, "plan")  # warm outside
    assert M.wanted(plan, 1300, 20.6, 0.6, m, None, early_off=True) == (21, "plan")  # not learned


def test_limits_of_leads():
    assert M.preheat_minutes(30, 5, 0.1) == 150
    assert M.preheat_minutes(30, 5, 0.1, slow_system=True) == 300
    assert M.coast_minutes(0.001, 21, -10, 1) == 60
