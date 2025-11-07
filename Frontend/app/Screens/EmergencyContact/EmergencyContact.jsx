import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  FlatList,
  Alert,
  ActivityIndicator,
} from "react-native";
import * as SMS from "expo-sms";
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import axios from "axios";

// 🔥 Apna IP address yahan daal do
const API_URL = "http://192.168.100.21:5000/api/contacts";

export default function EmergencyContact() {
  const router = useRouter();

  const [modalVisible, setModalVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);
  const [editingContact, setEditingContact] = useState(null);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [relationship, setRelationship] = useState("");
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Load contacts from backend
  useEffect(() => {
    fetchContacts();
  }, []);

  // 🔥 NEW: Save contacts to AsyncStorage whenever contacts change
  useEffect(() => {
    if (contacts.length >= 0) {
      saveToAsyncStorage(contacts);
    }
  }, [contacts]);

  // 💾 Save to AsyncStorage for ShareLocation screen
  const saveToAsyncStorage = async (contactsList) => {
    try {
      await AsyncStorage.setItem('emergencyContacts', JSON.stringify(contactsList));
      console.log('✅ Saved to AsyncStorage:', contactsList);
    } catch (error) {
      console.log('❌ Error saving to AsyncStorage:', error);
    }
  };

  // 📥 Fetch all contacts from backend
  const fetchContacts = async () => {
    try {
      setLoading(true);
      const response = await axios.get(API_URL);
      if (response.data.success) {
        setContacts(response.data.contacts);
        // 🔥 Save to AsyncStorage immediately
        await saveToAsyncStorage(response.data.contacts);
      }
    } catch (err) {
      console.log("Error fetching contacts:", err);
      Alert.alert("Error", "Failed to load contacts from server");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // 📤 Add or Edit contact
  const handleAddOrEditContact = async () => {
    if (!fullName || !phoneNumber || !relationship) {
      Alert.alert("Missing Info", "Please fill all fields.");
      return;
    }

    try {
      setLoading(true);

      if (editingContact) {
        // Update existing contact
        const response = await axios.put(
          `${API_URL}/${editingContact._id}`,
          { fullName, phoneNumber, relationship }
        );

        if (response.data.success) {
          Alert.alert("Success", "Contact updated successfully!");
          await fetchContacts(); // Refresh list & sync AsyncStorage
        }
      } else {
        // Add new contact
        const response = await axios.post(API_URL, {
          fullName,
          phoneNumber,
          relationship,
        });

        if (response.data.success) {
          Alert.alert("Success", "Contact added successfully!");
          await fetchContacts(); // Refresh list & sync AsyncStorage
        }
      }

      closeModal();
    } catch (err) {
      console.log("Error saving contact:", err);
      Alert.alert("Error", "Failed to save contact");
    } finally {
      setLoading(false);
    }
  };

  // 🗑️ Delete contact
  const handleDeleteContact = (id) => {
    Alert.alert(
      "Delete Contact",
      "Are you sure you want to delete this contact?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              const response = await axios.delete(`${API_URL}/${id}`);
              if (response.data.success) {
                Alert.alert("Success", "Contact deleted successfully!");
                await fetchContacts(); // Refresh list & sync AsyncStorage
              }
              setMenuVisible(false);
            } catch (err) {
              console.log("Error deleting contact:", err);
              Alert.alert("Error", "Failed to delete contact");
            }
          },
        },
      ]
    );
  };

  // 📲 Send SMS
  const handleSendSMS = async (phone) => {
    const isAvailable = await SMS.isAvailableAsync();
    if (!isAvailable) {
      Alert.alert("SMS not supported on this device");
      return;
    }

    await SMS.sendSMSAsync(
      [phone],
      "🚨 Health Alert: Abnormal vitals detected! Please check immediately."
    );
  };

  const openModalForEdit = (contact) => {
    setEditingContact(contact);
    setFullName(contact.fullName);
    setPhoneNumber(contact.phoneNumber);
    setRelationship(contact.relationship);
    setModalVisible(true);
    setMenuVisible(false);
  };

  const closeModal = () => {
    setModalVisible(false);
    setEditingContact(null);
    setFullName("");
    setPhoneNumber("");
    setRelationship("");
  };

  const openMenu = (contact) => {
    setSelectedContact(contact);
    setMenuVisible(true);
  };

  const renderContact = ({ item }) => (
    <View style={styles.contactCard}>
      <View style={styles.contactLeft}>
        <Ionicons name="person-circle" size={45} color="#007BFF" />
        <View>
          <Text style={styles.contactName}>{item.fullName}</Text>
          <Text style={styles.contactDetails}>
            {item.relationship} • {item.phoneNumber}
          </Text>
        </View>
      </View>

      <View style={styles.contactActions}>
        <TouchableOpacity onPress={() => handleSendSMS(item.phoneNumber)}>
          <Ionicons name="chatbubble-ellipses-outline" size={23} color="#007BFF" />
        </TouchableOpacity>
        <TouchableOpacity onPress={() => openMenu(item)}>
          <Ionicons name="ellipsis-vertical" size={23} color="#475569" />
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      {/* Header with Back Button */}
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Ionicons name="chevron-back-outline" size={28} color="#828c97ff" />
        </TouchableOpacity>
        <Text style={styles.title}>Emergency Contacts</Text>
      </View>

      <Text style={styles.infoBox}>
        🚨 Contacts below will be notified via SMS if abnormal vitals are detected.
      </Text>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setModalVisible(true)}
      >
        <Ionicons name="add-circle-outline" size={24} color="#fff" />
        <Text style={styles.addButtonText}>Add Contact</Text>
      </TouchableOpacity>

      {loading && contacts.length === 0 ? (
        <ActivityIndicator size="large" color="#007BFF" style={{ marginTop: 50 }} />
      ) : (
        <FlatList
          data={contacts}
          keyExtractor={(item) => item._id}
          renderItem={renderContact}
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchContacts();
          }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>No contacts added yet.</Text>
          }
          contentContainerStyle={{ marginTop: 20, width: "100%" }}
        />
      )}

      {/* Add/Edit Modal */}
      <Modal
        transparent={true}
        animationType="fade"
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <Text style={styles.modalTitle}>
              {editingContact ? "Edit Contact" : "Add Emergency Contact"}
            </Text>

            <TextInput
              placeholder="Full Name"
              style={styles.input}
              value={fullName}
              onChangeText={setFullName}
            />
            <TextInput
              placeholder="Phone Number"
              keyboardType="phone-pad"
              style={styles.input}
              value={phoneNumber}
              onChangeText={setPhoneNumber}
            />
            <TextInput
              placeholder="Relationship"
              style={styles.input}
              value={relationship}
              onChangeText={setRelationship}
            />

            <View style={styles.modalButtonContainer}>
              <TouchableOpacity style={styles.cancelButton} onPress={closeModal}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.addContactButton}
                onPress={handleAddOrEditContact}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.addContactButtonText}>
                    {editingContact ? "Save Changes" : "Add"}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 3-dot menu */}
      <Modal
        transparent
        animationType="fade"
        visible={menuVisible}
        onRequestClose={() => setMenuVisible(false)}
      >
        <TouchableOpacity
          style={styles.menuOverlay}
          activeOpacity={1}
          onPressOut={() => setMenuVisible(false)}
        >
          <View style={styles.menuContainer}>
            <TouchableOpacity
              style={styles.menuOption}
              onPress={() => openModalForEdit(selectedContact)}
            >
              <Ionicons name="create-outline" size={20} color="#1E293B" />
              <Text style={styles.menuText}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.menuOption}
              onPress={() => handleDeleteContact(selectedContact._id)}
            >
              <Ionicons name="trash-outline" size={20} color="#EF4444" />
              <Text style={[styles.menuText, { color: "#EF4444" }]}>Delete</Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F9FAFB",
    padding: 20,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 20,
    marginBottom: 5,
  },
  backButton: {
    marginRight: 10,
    padding: 5,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#1E293B",
  },
  infoBox: {
    backgroundColor: "#FFE5E5",
    color: "#B00020",
    padding: 10,
    borderRadius: 8,
    textAlign: "center",
    marginTop: 10,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#007BFF",
    paddingVertical: 12,
    justifyContent: "center",
    borderRadius: 10,
    marginTop: 20,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  addButtonText: {
    color: "#fff",
    fontSize: 17,
    fontWeight: "600",
    marginLeft: 8,
  },
  emptyText: {
    marginTop: 50,
    textAlign: "center",
    fontSize: 16,
    color: "#6B7280",
  },
  contactCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#fff",
    borderRadius: 12,
    padding: 15,
    marginBottom: 12,
    marginHorizontal: 5,
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 1,
  },
  contactLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  contactName: {
    fontSize: 17,
    fontWeight: "600",
    color: "#1E293B",
  },
  contactDetails: {
    fontSize: 14,
    color: "#64748B",
  },
  contactActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
  },
  modalContainer: {
    width: "85%",
    backgroundColor: "#fff",
    borderRadius: 14,
    padding: 20,
    elevation: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1E293B",
    textAlign: "center",
    marginBottom: 20,
  },
  input: {
    borderWidth: 1,
    borderColor: "#D1D5DB",
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    fontSize: 16,
  },
  modalButtonContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  cancelButton: {
    backgroundColor: "#E5E7EB",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  cancelButtonText: {
    color: "#374151",
    fontWeight: "600",
  },
  addContactButton: {
    backgroundColor: "#007BFF",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 8,
  },
  addContactButtonText: {
    color: "#fff",
    fontWeight: "600",
  },
  menuOverlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  menuContainer: {
    backgroundColor: "#fff",
    width: 180,
    borderRadius: 10,
    paddingVertical: 8,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 5,
  },
  menuOption: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    paddingHorizontal: 15,
    gap: 10,
  },
  menuText: {
    fontSize: 16,
    color: "#1E293B",
  },
});