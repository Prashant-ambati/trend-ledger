#pragma once
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <fstream>
#include <map>
#include <sstream>
#include <stdexcept>
#include <string>
#include <vector>
using Time = std::int64_t;
struct Update {
  Time t;
  bool snapshot, bid;
  int tick, usd;
};
struct Fill {
  int filled, levels;
  double price;
};
struct Book {
  // Store negative bid ticks so both maps iterate best first.
  std::map<int, int> bids, asks;
  bool active = false, in_snapshot = false;
  void apply(const Update &e) {
    if (e.snapshot && !in_snapshot) {
      bids.clear();
      asks.clear();
      active = true;
    }
    in_snapshot = e.snapshot;
    if (!active)
      return;
    auto &side = e.bid ? bids : asks;
    const int key = e.bid ? -e.tick : e.tick;
    if (e.usd)
      side[key] = e.usd;
    else
      side.erase(key);
  }
  double mid() const {
    if (bids.empty() || asks.empty() ||
        -bids.begin()->first >= asks.begin()->first)
      throw std::runtime_error("Invalid BBO");
    return (asks.begin()->first - bids.begin()->first) / 4.;
  }
  // Counterfactual immediate-or-cancel order. Inverse contract quantities
  // are USD face value. Divide total USD by BTC to get effective price.
  Fill sweep(bool buy, int usd) const {
    if (usd <= 0)
      throw std::invalid_argument("positive size required");
    int done = 0, n = 0;
    double btc = 0;
    for (auto [ticks, qty] : buy ? asks : bids) {
      int take = std::min(qty, usd - done);
      btc += 2. * take / std::abs(ticks);
      done += take;
      ++n;
      if (done == usd)
        break;
    }
    return {done, n, done ? done / btc : 0};
  }
};
inline std::vector<Update> load() {
  std::ifstream in("feed.csv");
  std::string line;
  if (!std::getline(in, line))
    throw std::runtime_error("Run fetch.py first");
  std::vector<Update> rows;
  while (std::getline(in, line)) {
    std::istringstream s(line);
    std::string x[8];
    for (auto &field : x)
      if (!std::getline(s, field, ','))
        throw std::runtime_error("Short row");
    const double ticks = 2 * std::stod(x[6]), q = std::stod(x[7]);
    const auto t = std::stoll(x[3]);
    if (x[0] != "deribit" || x[1] != "BTC-PERPETUAL" ||
        (x[4] != "true" && x[4] != "false") ||
        (x[5] != "ask" && x[5] != "bid") || ticks <= 0 || ticks > 10000000 ||
        q < 0 || q > 2e9 || ticks != std::floor(ticks) || q != std::floor(q) ||
        (!rows.empty() && t < rows.back().t))
      throw std::runtime_error("Invalid update");
    rows.push_back({t, x[4] == "true", x[5] == "bid", int(ticks), int(q)});
  }
  if (rows.empty())
    throw std::runtime_error("Empty input");
  return rows;
}
struct Replay {
  const std::vector<Update> &rows;
  Book book{};
  size_t i = 0;
  Time now = 0;
  const Book &at(Time t) {
    if (t < now || t > rows.back().t)
      throw std::out_of_range("Replay clock");
    while (i < rows.size() && rows[i].t <= t)
      book.apply(rows[i++]);
    now = t;
    return book;
  }
};
