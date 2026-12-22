#pragma once
#include <deque>
struct Order {
  int side;
  int quantity(int face) const { return face; }
};
struct Experiment {
  std::deque<double> history;
  Order decide(double mid) {
    history.push_back(mid);
    if (history.size() <= 5)
      return {0};
    double prior = history.front();
    history.pop_front();
    return {(mid > prior) - (mid < prior)};
  }
};
