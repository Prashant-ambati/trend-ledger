#include "book.hpp"
#include "experiment.hpp"
#include <array>
#include <cassert>
#include <random>
int main() {
  std::vector<Update> v = {
      {1, false, true, 222, 100}, {2, true, true, 198, 30},
      {2, true, false, 202, 10},  {2, true, false, 204, 20},
      {3, false, false, 202, 0},  {3, false, true, 198, 20},
      {4, true, false, 210, 10},  {4, true, true, 206, 30}};
  Replay r{v};
  assert(!r.at(1).active);
  auto &b = r.at(2);
  assert(b.mid() == 100);
  auto f = b.sweep(true, 20);
  assert(f.filled == 20 && f.levels == 2 &&
         std::abs(f.price - 20 / (10. / 101 + 10. / 102)) < 1e-10);
  assert(b.sweep(true, 40).filled == 30);
  assert(b.sweep(false, 40).filled == 30);
  assert(r.at(3).mid() == 100.5 && b.sweep(false, 40).filled == 20);
  assert(r.at(4).mid() == 104 && b.asks.size() == 1 && b.bids.size() == 1);
  try {
    r.at(2);
    assert(false);
  } catch (const std::out_of_range &) {
  }
  Experiment e;
  for (int i = 0; i < 5; i++)
    assert(e.decide(100).side == 0);
  assert(e.decide(101).side == 1);
  assert(e.decide(99).side == -1);
  // Differential test against a dense tick array with linear scans.
  std::mt19937 rng(42);
  std::array<int, 401> dense{};
  Book live;
  for (int i = 0; i < 25000; ++i) {
    bool buy = rng() % 2;
    int tick = buy ? 201 + rng() % 200 : 200 - rng() % 200;
    int amount = 10 * (rng() % 11);
    dense[tick] = amount;
    live.apply({i, i == 0, !buy, tick, amount});
    int target = 1 + rng() % 10000, filled = 0, count = 0;
    long double base = 0;
    for (int k = 0; k < 200 && filled < target; k++) {
      int price = buy ? 201 + k : 200 - k;
      if (!dense[price])
        continue;
      int take = std::min(target - filled, dense[price]);
      base += take / (price * .5L);
      filled += take;
      ++count;
    }
    auto result = live.sweep(buy, target);
    assert(filled == result.filled && count == result.levels);
    if (filled)
      assert(std::abs(result.price - filled / base) < 1e-9);
  }
}
