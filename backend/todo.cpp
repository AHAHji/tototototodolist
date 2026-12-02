#include <iostream>
#include <fstream>
#include <sstream>
#include <string>

using namespace std;

const int MAX = 100;

class Task {
private:
    string title;
    bool done;

public:
    Task() {
        title = "";
        done = false;
    }

    void setTask(string t, bool taskDone = false) {
        title = t;
        done = taskDone;
    }

    void editTask(string t) {
        title = t;
    }

    void markComplete() {
        done = true;
    }

    void markIncomplete() {
        done = false;
    }

    bool isDone() const {
        return done;
    }

    string getTitle() const {
        return title;
    }

    void show(int number) {
        cout << number << ". ";
        if (done) {
            cout << "[DONE] ";
        } else {
            cout << "[    ] ";
        }
        cout << title << "\n";
    }
};

void loadTasks(Task tasks[], int &count) {
    ifstream file("tasks.txt");
    string line;

    while (count < MAX && getline(file, line)) {
        if (line.empty()) continue;

        stringstream row(line);
        string doneValue;
        if (!getline(row, doneValue, '|') || (doneValue != "0" && doneValue != "1")) {
            continue;
        }

        string title;
        getline(row, title);
        tasks[count].setTask(title, doneValue == "1");
        count++;
    }
}

void saveTasks(const Task tasks[], int count) {
    ofstream file("tasks.txt", ios::trunc);
    if (!file) {
        cerr << "Could not open tasks.txt for saving.\n";
        return;
    }

    for (int i = 0; i < count; i++) {
        file << (tasks[i].isDone() ? 1 : 0) << "|" << tasks[i].getTitle() << "\n";
    }
    file.flush();
    const bool writeFailed = !file;
    file.close();
    if (writeFailed || file.fail()) {
        cerr << "Could not save tasks.txt.\n";
    }
}

int main() {
    Task tasks[MAX];
    int count = 0;
    int choice;
    loadTasks(tasks, count);

    do {
        cout << "\n--- TO-DO LIST ---\n";
        cout << "1. Add Task\n";
        cout << "2. View All Tasks\n";
        cout << "3. View Pending Tasks\n";
        cout << "4. View Completed Tasks\n";
        cout << "5. Mark Task as Complete\n";
        cout << "6. Mark Task as Incomplete\n";
        cout << "7. Edit Task\n";
        cout << "8. Remove Task\n";
        cout << "9. Clear Completed Tasks\n";
        cout << "0. Exit\n";
        cout << "Enter choice: ";
        cin >> choice;
        cin.ignore(); // clear newline before getline

        if (choice == 1) {
            if (count < MAX) {
                string text;
                cout << "Enter task: ";
                getline(cin, text);
                tasks[count].setTask(text);
                count++;
                saveTasks(tasks, count);
                cout << "Task added.\n";
            } else {
                cout << "List is full.\n";
            }
        }
        else if (choice == 2) {
            if (count == 0) {
                cout << "No tasks found.\n";
            } else {
                for (int i = 0; i < count; i++) {
                    tasks[i].show(i + 1);
                }
            }
        }
        else if (choice == 3) {
            bool found = false;
            for (int i = 0; i < count; i++) {
                if (!tasks[i].isDone()) {
                    tasks[i].show(i + 1);
                    found = true;
                }
            }
            if (!found) cout << "No pending tasks.\n";
        }
        else if (choice == 4) {
            bool found = false;
            for (int i = 0; i < count; i++) {
                if (tasks[i].isDone()) {
                    tasks[i].show(i + 1);
                    found = true;
                }
            }
            if (!found) cout << "No completed tasks.\n";
        }
        else if (choice == 5) {
            int num;
            cout << "Enter task number to mark complete: ";
            cin >> num;
            if (num >= 1 && num <= count) {
                tasks[num - 1].markComplete();
                saveTasks(tasks, count);
                cout << "Marked as complete.\n";
            } else {
                cout << "Invalid task number.\n";
            }
        }
        else if (choice == 6) {
            int num;
            cout << "Enter task number to mark incomplete: ";
            cin >> num;
            if (num >= 1 && num <= count) {
                tasks[num - 1].markIncomplete();
                saveTasks(tasks, count);
                cout << "Marked as incomplete.\n";
            } else {
                cout << "Invalid task number.
";
            }
        }
        else if (choice == 7) {
            int num;
            cout << "Enter task number to edit: ";
            cin >> num;
            cin.ignore();
            if (num >= 1 && num <= count) {
                string newText;
                cout << "Enter new task title: ";
                getline(cin, newText);
                tasks[num - 1].editTask(newText);
                saveTasks(tasks, count);
                cout << "Task updated.\n";
            } else {
                cout << "Invalid task number.\n";
            }
        }
        else if (choice == 8) {
            int num;
            cout << "Enter task number to remove: ";
            cin >> num;
            if (num >= 1 && num <= count) {
                for (int i = num - 1; i < count - 1; i++) {
                    tasks[i] = tasks[i + 1];
                }
                count--;
                saveTasks(tasks, count);
                cout << "Task removed.\n";
            } else {
                cout << "Invalid task number.\n";
            }
        }
        else if (choice == 9) {
            int newCount = 0;
            for (int i = 0; i < count; i++) {
                if (!tasks[i].isDone()) {
                    tasks[newCount] = tasks[i];
                    newCount++;
                }
            }
            count = newCount;
            saveTasks(tasks, count);
            cout << "Completed tasks cleared.\n";
        }
        else if (choice == 0) {
            cout << "Goodbye!\n";
        }
        else {
            cout << "Invalid choice.\n";
        }

    } while (choice != 0);

    return 0;
}
