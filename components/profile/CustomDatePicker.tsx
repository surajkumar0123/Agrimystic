import React, { useState } from "react";
import {
  StyleSheet,
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  Dimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";

interface CustomDatePickerProps {
  visible: boolean;
  onClose: () => void;
  onSelectDate: (date: Date) => void;
  initialDate?: Date;
  maxDate?: Date;
}

const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
  visible,
  onClose,
  onSelectDate,
  initialDate = new Date(),
  maxDate = new Date(),
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(
    initialDate || new Date()
  );
  const [selectedYear, setSelectedYear] = useState<number>(
    initialDate ? initialDate.getFullYear() : new Date().getFullYear()
  );
  const [selectedMonth, setSelectedMonth] = useState<number>(
    initialDate ? initialDate.getMonth() : new Date().getMonth()
  );
  
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 100 }, (_, i) => currentYear - i);
  const months = [
    "January", "February", "March", "April", "May", "June", 
    "July", "August", "September", "October", "November", "December"
  ];

  const getDaysInMonth = (year: number, month: number) => {
    return new Date(year, month + 1, 0).getDate();
  };

  const generateDays = () => {
    const daysInMonth = getDaysInMonth(selectedYear, selectedMonth);
    return Array.from({ length: daysInMonth }, (_, i) => i + 1);
  };

  const handleYearSelect = (year: number) => {
    setSelectedYear(year);
    const newDate = new Date(selectedDate);
    newDate.setFullYear(year);
    
    // Handle February 29 edge case when changing from leap year to non-leap year
    const daysInNewMonth = getDaysInMonth(year, newDate.getMonth());
    if (newDate.getDate() > daysInNewMonth) {
      newDate.setDate(daysInNewMonth);
    }
    
    setSelectedDate(newDate);
  };

  const handleMonthSelect = (monthIndex: number) => {
    setSelectedMonth(monthIndex);
    const newDate = new Date(selectedDate);
    newDate.setMonth(monthIndex);
    
    // Handle edge case when selected day exceeds days in new month
    const daysInNewMonth = getDaysInMonth(newDate.getFullYear(), monthIndex);
    if (newDate.getDate() > daysInNewMonth) {
      newDate.setDate(daysInNewMonth);
    }
    
    setSelectedDate(newDate);
  };

  const handleDaySelect = (day: number) => {
    const newDate = new Date(selectedDate);
    newDate.setDate(day);
    setSelectedDate(newDate);
  };

  const isMaxDateExceeded = (year: number, month: number, day: number) => {
    if (!maxDate) return false;
    
    const dateToCheck = new Date(year, month, day);
    return dateToCheck > maxDate;
  };

  const confirmSelection = () => {
    onSelectDate(selectedDate);
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalContainer}>
        <View style={styles.pickerContainer}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Select Date</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#2E7D32" />
            </TouchableOpacity>
          </View>

          <View style={styles.selectionContainer}>
            <View style={styles.pickerColumn}>
              <Text style={styles.pickerTitle}>Year</Text>
              <ScrollView 
                style={styles.scrollSelector}
                showsVerticalScrollIndicator={false}
              >
                {years.map((year) => (
                  <TouchableOpacity
                    key={`year-${year}`}
                    style={[
                      styles.optionItem,
                      selectedYear === year && styles.selectedOption
                    ]}
                    onPress={() => handleYearSelect(year)}
                    disabled={isMaxDateExceeded(year, selectedMonth, selectedDate.getDate())}
                  >
                    <Text 
                      style={[
                        styles.optionText,
                        selectedYear === year && styles.selectedOptionText,
                        isMaxDateExceeded(year, selectedMonth, selectedDate.getDate()) && styles.disabledOption
                      ]}
                    >
                      {year}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.pickerColumn}>
              <Text style={styles.pickerTitle}>Month</Text>
              <ScrollView 
                style={styles.scrollSelector}
                showsVerticalScrollIndicator={false}
              >
                {months.map((month, index) => (
                  <TouchableOpacity
                    key={`month-${index}`}
                    style={[
                      styles.optionItem,
                      selectedMonth === index && styles.selectedOption
                    ]}
                    onPress={() => handleMonthSelect(index)}
                    disabled={isMaxDateExceeded(selectedYear, index, selectedDate.getDate())}
                  >
                    <Text 
                      style={[
                        styles.optionText,
                        selectedMonth === index && styles.selectedOptionText,
                        isMaxDateExceeded(selectedYear, index, selectedDate.getDate()) && styles.disabledOption
                      ]}
                    >
                      {month}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={styles.pickerColumn}>
              <Text style={styles.pickerTitle}>Day</Text>
              <ScrollView 
                style={styles.scrollSelector}
                showsVerticalScrollIndicator={false}
              >
                {generateDays().map((day) => (
                  <TouchableOpacity
                    key={`day-${day}`}
                    style={[
                      styles.optionItem,
                      selectedDate.getDate() === day && styles.selectedOption
                    ]}
                    onPress={() => handleDaySelect(day)}
                    disabled={isMaxDateExceeded(selectedYear, selectedMonth, day)}
                  >
                    <Text 
                      style={[
                        styles.optionText,
                        selectedDate.getDate() === day && styles.selectedOptionText,
                        isMaxDateExceeded(selectedYear, selectedMonth, day) && styles.disabledOption
                      ]}
                    >
                      {day}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>

          <View style={styles.selectedDateDisplay}>
            <Text style={styles.selectedDateText}>
              Selected: {months[selectedDate.getMonth()]} {selectedDate.getDate()}, {selectedDate.getFullYear()}
            </Text>
          </View>

          <View style={styles.buttonContainer}>
            <TouchableOpacity 
              style={styles.cancelButton} 
              onPress={onClose}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.confirmButton} 
              onPress={confirmSelection}
            >
              <Text style={styles.confirmButtonText}>Confirm</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const { width } = Dimensions.get("window");

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
  },
  pickerContainer: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    width: width * 0.9,
    maxHeight: 500,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: "bold",
    color: "#212121",
  },
  selectionContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  pickerColumn: {
    flex: 1,
    marginHorizontal: 5,
    height: 240,
  },
  pickerTitle: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#2E7D32",
    marginBottom: 8,
    textAlign: "center",
  },
  scrollSelector: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#E0E0E0",
    borderRadius: 8,
  },
  optionItem: {
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#F0F0F0",
  },
  selectedOption: {
    backgroundColor: "#E8F5E9",
  },
  optionText: {
    fontSize: 16,
    color: "#424242",
  },
  selectedOptionText: {
    color: "#2E7D32",
    fontWeight: "bold",
  },
  disabledOption: {
    color: "#BDBDBD",
  },
  selectedDateDisplay: {
    padding: 10,
    backgroundColor: "#F5F5F5",
    borderRadius: 8,
    alignItems: "center",
    marginBottom: 20,
  },
  selectedDateText: {
    fontSize: 16,
    color: "#2E7D32",
    fontWeight: "500",
  },
  buttonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    marginRight: 8,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#2E7D32",
    borderRadius: 8,
  },
  cancelButtonText: {
    color: "#2E7D32",
    fontSize: 16,
    fontWeight: "500",
  },
  confirmButton: {
    flex: 1,
    paddingVertical: 12,
    marginLeft: 8,
    alignItems: "center",
    backgroundColor: "#2E7D32",
    borderRadius: 8,
  },
  confirmButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "500",
  },
});

export default CustomDatePicker;