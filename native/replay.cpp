#include "book.hpp"
#include "experiment.hpp"
#include <chrono>
#include <iomanip>
#include <iostream>
using Clock = std::chrono::steady_clock;
constexpr Time second = 1000000, start = 1704067200LL * second;
constexpr int delays[] = {0, 50, 250},
              sizes[] = {10000, 100000, 500000, 1000000};
struct Stats {
  std::vector<double> cost, depth;
  int partial = 0;
  void add(const Book &b, bool buy, int usd, double arrival) {
    auto f = b.sweep(buy, usd);
    if (f.filled < usd) {
      ++partial;
      return;
    }
    cost.push_back(10000 * (buy ? 1 : -1) * (f.price / arrival - 1));
    depth.push_back(f.levels);
  }
  void print() {
    if (cost.empty())
      throw std::runtime_error("No complete orders");
    std::sort(cost.begin(), cost.end());
    auto quantile = [&](double p) {
      return cost[size_t(std::ceil(p * cost.size())) - 1];
    };
    auto mean = [](auto first, auto last) {
      double sum = 0;
      for (auto it = first; it != last; ++it)
        sum += *it;
      return sum / (last - first);
    };
    auto k = size_t(std::ceil(cost.size() * .05));
    std::cout << cost.size() << ',' << partial << ','
              << mean(cost.begin(), cost.end()) << ',' << quantile(.5) << ','
              << quantile(.95) << ',' << quantile(.99) << ','
              << mean(cost.end() - k, cost.end()) << ','
              << mean(depth.begin(), depth.end()) << '\n';
  }
};
int main(int argc, char **argv) {
  auto rows = load();
  if (argc == 2 && std::string(argv[1]) == "bench") {
    std::vector<double> times;
    for (int j = 0; j < 8; j++) {
      const auto before = Clock::now();
      Book b;
      for (auto &e : rows)
        b.apply(e);
      double ms =
          std::chrono::duration<double, std::milli>(Clock::now() - before)
              .count();
      if (j)
        times.push_back(ms);
      std::cerr << b.mid() << ' ';
    }
    std::sort(times.begin(), times.end());
    std::cout << "rows,fastest_ms,median_ms,slowest_ms,rows_per_second\n"
              << rows.size() << ',' << times.front() << ',' << times[3] << ','
              << times.back() << ',' << std::fixed << std::setprecision(0)
              << rows.size() * 1000 / times[3] << '\n';
    return 0;
  }
  Replay replay{rows};
  Experiment exp;
  Stats results[4][3];
  for (Time t = start + 60 * second; t < start + 3599 * second; t += second) {
    const double mid = replay.at(t).mid();
    const auto order = exp.decide(mid);
    if (!order.side)
      continue;
    for (int j = 0; j < 3; j++) {
      auto &b = replay.at(t + 1000 * delays[j]);
      b.mid();
      for (int k = 0; k < 4; k++)
        results[k][j].add(b, order.side > 0, order.quantity(sizes[k]), mid);
    }
  }
  std::cout << "face_usd,delay_ms,full,partial,mean_bp,median_bp,p95_bp,p99_bp,"
               "worst5_mean_bp,mean_levels\n"
            << std::setprecision(10);
  for (int k = 0; k < 4; k++)
    for (int j = 0; j < 3; j++) {
      std::cout << sizes[k] << ',' << delays[j] << ',';
      results[k][j].print();
    }
}
