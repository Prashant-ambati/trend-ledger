CXXFLAGS=-std=c++20 -O3 -Wall -Wextra -Werror
replay: replay.cpp book.hpp experiment.hpp
	$(CXX) $(CXXFLAGS) replay.cpp -o replay
test: checks.cpp book.hpp experiment.hpp
	$(CXX) $(CXXFLAGS) checks.cpp -o checks
	./checks
feed.csv: fetch.py
	python3 fetch.py
report: replay feed.csv
	./replay > reproduced.csv
bench: replay feed.csv
	./replay bench
.PHONY: test report bench
